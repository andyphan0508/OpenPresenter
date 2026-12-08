//! op-stream: reads length-prefixed encoder packets from stdin, fans them out to RTMP(S) destinations and an MP4 file,
//! and reports state as JSON lines on stdout. Stream keys are never printed.

mod proto;
mod record;
mod rtmp;

use proto::*;
use serde_json::{json, Value};
use std::io::Write;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncReadExt, Stdin};
use tokio::sync::{mpsc, watch};
use tokio::time::timeout;

pub struct VCfg {
    pub sps: Vec<u8>,
    pub pps: Vec<u8>,
}

/// One encoded packet, already converted to what RTMP/MP4 want (AVCC video, raw AAC audio).
#[derive(Clone)]
pub struct Pkt {
    pub video: bool,
    pub key: bool,
    pub ts_us: i64, // relative to the first packet
    pub data: Arc<Vec<u8>>,
    pub cfg: Option<Arc<VCfg>>, // on key frames
}

#[derive(Default)]
pub struct Stats {
    pub bytes: AtomicU64,
    pub dropped: AtomicU64,
    pub live_since: AtomicU64, // unix seconds, 0 = not live
}

pub fn emit(v: Value) {
    let mut o = std::io::stdout().lock();
    let _ = writeln!(o, "{v}");
    let _ = o.flush();
}

pub fn emit_state(dest: &str, state: &str, message: Option<&str>) {
    emit(json!({ "type": "state", "dest": dest, "state": state, "message": message }));
}

pub fn log(msg: &str) {
    emit(json!({ "type": "log", "msg": msg }));
}

async fn read_frame(i: &mut Stdin) -> Option<(u8, Vec<u8>)> {
    let mut h = [0u8; 5];
    i.read_exact(&mut h).await.ok()?;
    let (t, len) = frame_header(&h);
    if len > 64 * 1024 * 1024 {
        return None;
    }
    let mut p = vec![0u8; len];
    i.read_exact(&mut p).await.ok()?;
    Some((t, p))
}

/// A bounded queue to one consumer. When it is full (slow network/disk) video is dropped until the next key frame.
struct Out {
    tx: mpsc::Sender<Pkt>,
    stats: Arc<Stats>,
    need_key: bool,
}

impl Out {
    fn push(&mut self, p: &Pkt) {
        if p.video {
            if self.need_key && !p.key {
                self.stats.dropped.fetch_add(1, Ordering::Relaxed);
                return;
            }
            self.need_key = false;
        }
        if self.tx.try_send(p.clone()).is_err() && !self.tx.is_closed() {
            self.stats.dropped.fetch_add(1, Ordering::Relaxed);
            self.need_key |= p.video;
        }
    }
}

#[tokio::main]
async fn main() {
    let mut stdin = tokio::io::stdin();
    let conf: Arc<Config> = match read_frame(&mut stdin).await {
        Some((T_CONFIG, p)) => match serde_json::from_slice(&p) {
            Ok(c) => Arc::new(c),
            Err(e) => return emit(json!({ "type": "log", "level": "error", "msg": format!("bad config: {e}") })),
        },
        _ => return,
    };

    let (stop_tx, stop_rx) = watch::channel(false);
    let mut outs: Vec<Out> = Vec::new();
    let mut dest_stats: Vec<(String, Arc<Stats>)> = Vec::new();
    let mut tasks = Vec::new();
    for d in conf.destinations.iter().cloned() {
        let (tx, rx) = mpsc::channel(256);
        let st = Arc::new(Stats::default());
        outs.push(Out { tx, stats: st.clone(), need_key: true });
        dest_stats.push((d.id.clone(), st.clone()));
        tasks.push(tokio::spawn(rtmp::run_dest(d, conf.clone(), rx, st, stop_rx.clone())));
    }

    let mut rec_out: Option<Out> = None;
    let mut rec_task = None;
    let rec_bytes = Arc::new(AtomicU64::new(0));
    if let Some(r) = conf.record.clone() {
        let (tx, rx) = mpsc::channel(2048);
        rec_out = Some(Out { tx, stats: Arc::new(Stats::default()), need_key: true });
        let (c, b, path) = (conf.clone(), rec_bytes.clone(), r.path.clone());
        rec_task = Some(tokio::spawn(async move {
            if let Err(e) = record::run_record(path.clone(), c, rx, b).await {
                emit(json!({ "type": "recording", "path": path, "error": e }));
            }
        }));
    }

    // ~1/s stats
    let (st2, rb2, rpath) = (dest_stats.clone(), rec_bytes.clone(), conf.record.as_ref().map(|r| r.path.clone()));
    let stats_task = tokio::spawn(async move {
        let mut last = vec![0u64; st2.len()];
        let mut tick = tokio::time::interval(Duration::from_secs(1));
        loop {
            tick.tick().await;
            let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs());
            for (i, (id, st)) in st2.iter().enumerate() {
                let b = st.bytes.load(Ordering::Relaxed);
                let since = st.live_since.load(Ordering::Relaxed);
                if since == 0 {
                    last[i] = b;
                    continue;
                }
                emit(json!({ "type": "stats", "dest": id, "kbps": (b - last[i]) * 8 / 1000, "bytes": b,
                    "dropped": st.dropped.load(Ordering::Relaxed), "uptimeSec": now.saturating_sub(since) }));
                last[i] = b;
            }
            if let Some(p) = &rpath {
                emit(json!({ "type": "recording", "path": p, "bytes": rb2.load(Ordering::Relaxed) }));
            }
        }
    });

    let mut base: Option<i64> = None;
    let mut cfg: Option<Arc<VCfg>> = None;
    while let Some((t, p)) = read_frame(&mut stdin).await {
        match t {
            T_VIDEO if p.len() > 9 => {
                let pts = i64::from_be_bytes(p[..8].try_into().unwrap());
                let a = annexb_to_avcc(&p[9..]);
                if let (Some(sps), Some(pps)) = (a.sps, a.pps) {
                    if cfg.as_ref().map_or(true, |c| c.sps != sps || c.pps != pps) {
                        cfg = Some(Arc::new(VCfg { sps, pps }));
                    }
                }
                let key = (p[8] != 0 || a.idr) && cfg.is_some();
                let pkt = Pkt {
                    video: true,
                    key,
                    ts_us: pts - *base.get_or_insert(pts),
                    data: Arc::new(a.data),
                    cfg: if key { cfg.clone() } else { None },
                };
                outs.iter_mut().chain(rec_out.iter_mut()).for_each(|o| o.push(&pkt));
            }
            T_AUDIO if p.len() > 8 => {
                let pts = i64::from_be_bytes(p[..8].try_into().unwrap());
                let pkt = Pkt { video: false, key: false, ts_us: pts - *base.get_or_insert(pts), data: Arc::new(p[8..].to_vec()), cfg: None };
                outs.iter_mut().chain(rec_out.iter_mut()).for_each(|o| o.push(&pkt));
            }
            T_STOP => break,
            _ => {}
        }
    }

    // Stop: finish the recording first (writes moov), then drop the network connections.
    drop(rec_out);
    if let Some(t) = rec_task {
        let _ = timeout(Duration::from_secs(15), t).await;
        emit(json!({ "type": "recording", "path": conf.record.as_ref().map(|r| &r.path), "bytes": rec_bytes.load(Ordering::Relaxed), "final": true }));
    }
    let _ = stop_tx.send(true);
    drop(outs);
    for t in tasks {
        let _ = timeout(Duration::from_secs(3), t).await;
    }
    stats_task.abort();
}
