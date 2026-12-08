//! MP4 recorder: AVC + AAC samples straight from the encoder, `moov` written when the recording stops.

use crate::proto::Config;
use crate::{log, Pkt};
use bytes::Bytes;
use mp4::{
    AacConfig, AudioObjectType, AvcConfig, ChannelConfig, FourCC, MediaConfig, Mp4Config, Mp4Sample, Mp4Writer, SampleFreqIndex,
    TrackConfig, TrackType,
};
use std::fs::File;
use std::io::BufWriter;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use tokio::sync::mpsc;

const V_SCALE: u64 = 90_000;
const A_FRAME: u32 = 1024; // samples per AAC frame
const V_TRACK: u32 = 1;
const A_TRACK: u32 = 2;

struct Rec {
    w: Mp4Writer<BufWriter<File>>,
    base: i64,
    pv: Option<(u64, Vec<u8>, bool)>,
    last_dur: u32,
    audio_n: u64,
}

fn sample(start: u64, duration: u32, key: bool, data: Vec<u8>) -> Mp4Sample {
    Mp4Sample { start_time: start, duration, rendering_offset: 0, is_sync: key, bytes: Bytes::from(data) }
}

impl Rec {
    fn open(path: &str, conf: &Config, p: &Pkt) -> Result<Rec, String> {
        let cfg = p.cfg.as_ref().ok_or("keyframe không có SPS/PPS")?;
        let f = BufWriter::new(File::create(path).map_err(|e| format!("Không tạo được file: {e}"))?);
        let mut w = Mp4Writer::write_start(
            f,
            &Mp4Config { major_brand: FourCC::from(*b"isom"), minor_version: 512, compatible_brands: vec![FourCC::from(*b"isom"), FourCC::from(*b"mp42")], timescale: 1000 },
        )
        .map_err(|e| e.to_string())?;
        w.add_track(&TrackConfig {
            track_type: TrackType::Video,
            timescale: V_SCALE as u32,
            language: "und".into(),
            media_conf: MediaConfig::AvcConfig(AvcConfig {
                width: conf.video.width as u16,
                height: conf.video.height as u16,
                seq_param_set: cfg.sps.clone(),
                pic_param_set: cfg.pps.clone(),
            }),
        })
        .map_err(|e| e.to_string())?;
        w.add_track(&TrackConfig {
            track_type: TrackType::Audio,
            timescale: conf.audio.sample_rate,
            language: "und".into(),
            media_conf: MediaConfig::AacConfig(AacConfig {
                bitrate: 160_000,
                profile: AudioObjectType::AacLowComplexity,
                freq_index: if conf.audio.sample_rate == 44100 { SampleFreqIndex::Freq44100 } else { SampleFreqIndex::Freq48000 },
                chan_conf: if conf.audio.channels == 1 { ChannelConfig::Mono } else { ChannelConfig::Stereo },
            }),
        })
        .map_err(|e| e.to_string())?;
        Ok(Rec { w, base: p.ts_us, pv: None, last_dur: (V_SCALE / 30) as u32, audio_n: 0 })
    }

    fn video(&mut self, p: &Pkt) -> Result<(), String> {
        let start = ((p.ts_us - self.base).max(0) as u64) * V_SCALE / 1_000_000;
        if let Some((s, d, k)) = self.pv.take() {
            self.last_dur = (start.saturating_sub(s) as u32).max(1);
            self.w.write_sample(V_TRACK, &sample(s, self.last_dur, k, d)).map_err(|e| e.to_string())?;
        }
        self.pv = Some((start, p.data.to_vec(), p.key));
        Ok(())
    }

    fn audio(&mut self, p: &Pkt) -> Result<(), String> {
        let s = sample(self.audio_n * A_FRAME as u64, A_FRAME, true, p.data.to_vec());
        self.audio_n += 1;
        self.w.write_sample(A_TRACK, &s).map_err(|e| e.to_string())
    }

    fn finish(mut self) -> Result<(), String> {
        if let Some((s, d, k)) = self.pv.take() {
            self.w.write_sample(V_TRACK, &sample(s, self.last_dur, k, d)).map_err(|e| e.to_string())?;
        }
        self.w.write_end().map_err(|e| e.to_string())
    }
}

pub async fn run_record(path: String, conf: Arc<Config>, mut rx: mpsc::Receiver<Pkt>, bytes: Arc<AtomicU64>) -> Result<(), String> {
    let mut rec: Option<Rec> = None;
    while let Some(p) = rx.recv().await {
        if rec.is_none() {
            if !(p.video && p.key) {
                continue;
            }
            rec = Some(Rec::open(&path, &conf, &p)?);
        }
        let r = rec.as_mut().unwrap();
        bytes.fetch_add(p.data.len() as u64, Ordering::Relaxed);
        if p.video { r.video(&p)? } else { r.audio(&p)? }
    }
    match rec {
        Some(r) => r.finish()?,
        None => log("recording: no keyframe received, no file written"),
    }
    Ok(())
}
