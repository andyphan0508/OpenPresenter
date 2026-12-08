//! One RTMP(S) publisher per destination: connect, publish, pump packets, reconnect with backoff.

use crate::proto::{audio_tag, avc_config_record, hex_decode, video_tag, Config, DestCfg};
use crate::{emit_state, log, Pkt, Stats};
use bytes::Bytes;
use rml_rtmp::handshake::{Handshake, HandshakeProcessResult, PeerType};
use rml_rtmp::sessions::{
    ClientSession, ClientSessionConfig, ClientSessionEvent, ClientSessionResult, PublishRequestType, StreamMetadata,
};
use rml_rtmp::time::RtmpTimestamp;
use std::sync::atomic::Ordering;
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt, ReadHalf, WriteHalf};
use tokio::net::TcpStream;
use tokio::sync::{mpsc, watch};
use tokio::time::timeout;

const IO_TIMEOUT: Duration = Duration::from_secs(10);
const BACKOFF_S: [u64; 4] = [1, 2, 5, 10];

#[derive(Debug, PartialEq)]
pub struct Target {
    pub tls: bool,
    pub host: String,
    pub port: u16,
    pub app: String,
    pub tc_url: String,
    pub stream: String,
}

/// `rtmp[s]://host[:port]/app[/..][?q]` + key. The key (which may contain `?query`) is the stream name;
/// with an empty key the last path segment is used as the stream name.
pub fn parse_url(url: &str, key: &str) -> Result<Target, String> {
    let url = url.trim();
    let (tls, rest) = if let Some(r) = url.strip_prefix("rtmps://") {
        (true, r)
    } else if let Some(r) = url.strip_prefix("rtmp://") {
        (false, r)
    } else {
        return Err("URL phải bắt đầu bằng rtmp:// hoặc rtmps://".into());
    };
    let (authority, path) = rest.split_once('/').unwrap_or((rest, ""));
    let (host, port) = match authority.rsplit_once(':') {
        Some((h, p)) if !h.ends_with(']') || h.starts_with('[') => {
            (h.trim_matches(|c| c == '[' || c == ']'), p.parse::<u16>().map_err(|_| "Cổng không hợp lệ".to_string())?)
        }
        _ => (authority, if tls { 443 } else { 1935 }),
    };
    if host.is_empty() {
        return Err("Thiếu địa chỉ máy chủ".into());
    }
    let path = path.trim_matches('/');
    let mut key = key.trim().to_string();
    let app = if key.is_empty() {
        match path.rsplit_once('/') {
            Some((a, k)) => {
                key = k.to_string();
                a.to_string()
            }
            None => return Err("Thiếu khoá luồng".into()),
        }
    } else {
        path.to_string()
    };
    if app.is_empty() {
        return Err("URL thiếu tên ứng dụng (vd. /live)".into());
    }
    let tc_url = format!("{}://{}:{}/{}", if tls { "rtmps" } else { "rtmp" }, host, port, app);
    Ok(Target { tls, host: host.to_string(), port, app, tc_url, stream: key })
}

trait Io: AsyncRead + AsyncWrite + Unpin + Send {}
impl<T: AsyncRead + AsyncWrite + Unpin + Send> Io for T {}
type Rd = ReadHalf<Box<dyn Io>>;
type Wr = WriteHalf<Box<dyn Io>>;

#[allow(deprecated)]
async fn connect(t: &Target) -> Result<Box<dyn Io>, String> {
    let tcp = timeout(IO_TIMEOUT, TcpStream::connect((t.host.as_str(), t.port)))
        .await
        .map_err(|_| "Hết thời gian kết nối".to_string())?
        .map_err(|e| format!("Không kết nối được: {e}"))?;
    let _ = tcp.set_nodelay(true);
    if !t.tls {
        return Ok(Box::new(tcp));
    }
    let mut roots = rustls::RootCertStore::empty();
    roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
    let cfg = rustls::ClientConfig::builder_with_provider(Arc::new(rustls::crypto::ring::default_provider()))
        .with_safe_default_protocol_versions()
        .map_err(|e| e.to_string())?
        .with_root_certificates(roots)
        .with_no_client_auth();
    let name = rustls::pki_types::ServerName::try_from(t.host.clone()).map_err(|e| e.to_string())?;
    let tls = timeout(IO_TIMEOUT, tokio_rustls::TlsConnector::from(Arc::new(cfg)).connect(name, tcp))
        .await
        .map_err(|_| "Hết thời gian bắt tay TLS".to_string())?
        .map_err(|e| format!("Lỗi TLS: {e}"))?;
    Ok(Box::new(tls))
}

async fn wr(w: &mut Wr, b: &[u8]) -> Result<(), String> {
    if b.is_empty() {
        return Ok(());
    }
    timeout(IO_TIMEOUT, w.write_all(b))
        .await
        .map_err(|_| "Mạng quá chậm (ghi quá thời gian)".to_string())?
        .map_err(|e| format!("Lỗi ghi: {e}"))
}

async fn rd(r: &mut Rd, buf: &mut [u8]) -> Result<usize, String> {
    match timeout(IO_TIMEOUT, r.read(buf)).await {
        Err(_) => Err("Máy chủ không phản hồi".into()),
        Ok(Err(e)) => Err(format!("Lỗi đọc: {e}")),
        Ok(Ok(0)) => Err("Máy chủ đã đóng kết nối".into()),
        Ok(Ok(n)) => Ok(n),
    }
}

async fn flush_results(w: &mut Wr, rs: Vec<ClientSessionResult>) -> Result<Vec<ClientSessionEvent>, String> {
    let mut ev = Vec::new();
    for r in rs {
        match r {
            ClientSessionResult::OutboundResponse(p) => wr(w, &p.bytes).await?,
            ClientSessionResult::RaisedEvent(e) => ev.push(e),
            _ => {}
        }
    }
    Ok(ev)
}

async fn send_one(w: &mut Wr, r: Result<ClientSessionResult, rml_rtmp::sessions::ClientSessionError>) -> Result<(), String> {
    flush_results(w, vec![r.map_err(|e| e.to_string())?]).await.map(|_| ())
}

/// Connects, publishes and pumps packets until the connection fails. Err = reason to reconnect.
async fn session(t: &Target, conf: &Config, rx: &mut mpsc::Receiver<Pkt>, st: &Stats, id: &str, mut stop: watch::Receiver<bool>) -> Result<(), String> {
    let io = connect(t).await?;
    let (mut r, mut w) = tokio::io::split(io);
    let mut buf = vec![0u8; 64 * 1024];

    let mut hs = Handshake::new(PeerType::Client);
    wr(&mut w, &hs.generate_outbound_p0_and_p1().map_err(|e| e.to_string())?).await?;
    let mut pending = loop {
        let n = rd(&mut r, &mut buf).await?;
        match hs.process_bytes(&buf[..n]).map_err(|e| e.to_string())? {
            HandshakeProcessResult::InProgress { response_bytes } => wr(&mut w, &response_bytes).await?,
            HandshakeProcessResult::Completed { response_bytes, remaining_bytes } => {
                wr(&mut w, &response_bytes).await?;
                break remaining_bytes;
            }
        }
    };

    let mut cc = ClientSessionConfig::new();
    cc.tc_url = Some(t.tc_url.clone());
    let (mut sess, init) = ClientSession::new(cc).map_err(|e| e.to_string())?;
    flush_results(&mut w, init).await?;
    send_one(&mut w, sess.request_connection(t.app.clone())).await?;

    // connect -> createStream -> publish
    'publish: loop {
        if pending.is_empty() {
            let n = rd(&mut r, &mut buf).await?;
            pending = buf[..n].to_vec();
        }
        let rs = sess.handle_input(&std::mem::take(&mut pending)).map_err(|e| e.to_string())?;
        for e in flush_results(&mut w, rs).await? {
            match e {
                ClientSessionEvent::ConnectionRequestAccepted => {
                    send_one(&mut w, sess.request_publishing(t.stream.clone(), PublishRequestType::Live)).await?
                }
                ClientSessionEvent::ConnectionRequestRejected { description } => {
                    return Err(format!("Máy chủ từ chối kết nối: {description}"))
                }
                ClientSessionEvent::PublishRequestAccepted => break 'publish,
                _ => {}
            }
        }
    }

    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(1, |d| d.as_secs().max(1));
    st.live_since.store(now, Ordering::Relaxed);
    emit_state(id, "live", None);

    let mut meta = StreamMetadata::new();
    meta.video_width = Some(conf.video.width);
    meta.video_height = Some(conf.video.height);
    meta.video_codec_id = Some(7);
    meta.video_frame_rate = Some(conf.video.fps);
    meta.audio_codec_id = Some(10);
    meta.audio_sample_rate = Some(conf.audio.sample_rate);
    meta.audio_channels = Some(conf.audio.channels);
    meta.audio_is_stereo = Some(conf.audio.channels > 1);
    meta.encoder = Some("OpenPresenter".into());
    send_one(&mut w, sess.publish_metadata(&meta)).await?;

    let asc = hex_decode(&conf.audio.asc_hex);
    let mut base: Option<i64> = None; // first key frame (us); everything before it is dropped
    let (mut last_v, mut last_a) = (0u32, 0u32);
    loop {
        tokio::select! {
            _ = stop.changed() => {
                // Clean end of stream so the server sees a deleteStream, not a dropped socket.
                if let Ok(rs) = sess.stop_publishing() {
                    let _ = flush_results(&mut w, rs).await;
                }
                let _ = w.shutdown().await;
                return Ok(());
            }
            n = rd(&mut r, &mut buf) => {
                let n = n?;
                let rs = sess.handle_input(&buf[..n]).map_err(|e| e.to_string())?;
                flush_results(&mut w, rs).await?;
            }
            p = rx.recv() => {
                let Some(p) = p else { return Ok(()) };
                if base.is_none() {
                    // Fresh (re)connect: sequence headers go out with the first key frame.
                    let (true, Some(cfg)) = (p.video && p.key, p.cfg.as_ref()) else { continue };
                    base = Some(p.ts_us);
                    send_one(&mut w, sess.publish_video_data(Bytes::from(video_tag(true, 0, &avc_config_record(&cfg.sps, &cfg.pps))), RtmpTimestamp::new(0), false)).await?;
                    send_one(&mut w, sess.publish_audio_data(Bytes::from(audio_tag(0, &asc)), RtmpTimestamp::new(0), false)).await?;
                }
                let ts = ((p.ts_us - base.unwrap()).max(0) / 1000) as u32;
                let len = p.data.len() as u64;
                if p.video {
                    last_v = ts.max(last_v);
                    send_one(&mut w, sess.publish_video_data(Bytes::from(video_tag(p.key, 1, &p.data)), RtmpTimestamp::new(last_v), false)).await?;
                } else {
                    last_a = ts.max(last_a);
                    send_one(&mut w, sess.publish_audio_data(Bytes::from(audio_tag(1, &p.data)), RtmpTimestamp::new(last_a), false)).await?;
                }
                st.bytes.fetch_add(len, Ordering::Relaxed);
            }
        }
    }
}

pub async fn run_dest(cfg: DestCfg, conf: Arc<Config>, mut rx: mpsc::Receiver<Pkt>, st: Arc<Stats>, mut stop: watch::Receiver<bool>) {
    let id = cfg.id.clone();
    let target = match parse_url(&cfg.url, &cfg.key) {
        Ok(t) => t,
        Err(e) => return emit_state(&id, "error", Some(&e)),
    };
    log(&format!("{id}: -> {}:{} (tls={})", target.host, target.port, target.tls));
    let mut attempt = 0usize;
    let mut first = true;
    loop {
        emit_state(&id, if first { "connecting" } else { "reconnecting" }, None);
        while rx.try_recv().is_ok() {} // stale backlog is useless after a reconnect
        let res = tokio::select! {
            // The session ends itself cleanly on stop; this is the 2 s backstop for a hung connect.
            _ = async { let _ = stop.clone().wait_for(|s| *s).await; tokio::time::sleep(Duration::from_secs(2)).await } => break,
            r = session(&target, &conf, &mut rx, &st, &id, stop.clone()) => r,
        };
        let was_live = st.live_since.swap(0, Ordering::Relaxed) != 0;
        let Err(msg) = res else { break }; // queue closed = we are stopping
        if was_live {
            attempt = 0;
        }
        let wait = BACKOFF_S[attempt.min(BACKOFF_S.len() - 1)];
        attempt += 1;
        first = false;
        emit_state(&id, "reconnecting", Some(&format!("{msg} — thử lại sau {wait}s")));
        tokio::select! {
            _ = stop.wait_for(|s| *s) => break,
            _ = tokio::time::sleep(Duration::from_secs(wait)) => {}
        }
    }
    st.live_since.store(0, Ordering::Relaxed);
    emit_state(&id, "stopped", None);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn youtube() {
        let t = parse_url("rtmp://a.rtmp.youtube.com/live2", "abcd-1234").unwrap();
        assert_eq!(
            t,
            Target { tls: false, host: "a.rtmp.youtube.com".into(), port: 1935, app: "live2".into(), tc_url: "rtmp://a.rtmp.youtube.com:1935/live2".into(), stream: "abcd-1234".into() }
        );
    }

    #[test]
    fn facebook_key_with_query() {
        let t = parse_url("rtmps://live-api-s.facebook.com:443/rtmp/", "FB-1-0-Abc?s_bl=1&s_sc=VOD").unwrap();
        assert!(t.tls);
        assert_eq!((t.host.as_str(), t.port, t.app.as_str()), ("live-api-s.facebook.com", 443, "rtmp"));
        assert_eq!(t.stream, "FB-1-0-Abc?s_bl=1&s_sc=VOD");
        assert_eq!(parse_url("rtmps://h/rtmp/", "k").unwrap().port, 443);
    }

    #[test]
    fn custom_and_errors() {
        let t = parse_url("rtmp://127.0.0.1:1935/live", "testkey").unwrap();
        assert_eq!((t.port, t.app.as_str(), t.stream.as_str()), (1935, "live", "testkey"));
        // empty key: last path segment is the stream name
        let t = parse_url("rtmp://host/app/inst/streamname", "").unwrap();
        assert_eq!((t.app.as_str(), t.stream.as_str()), ("app/inst", "streamname"));
        assert!(parse_url("http://x/y", "k").is_err());
        assert!(parse_url("rtmp://host", "k").is_err());
        assert!(parse_url("rtmp://host/live", "").is_err());
    }
}
