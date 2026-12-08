//! Pure byte-level helpers: stdin framing, Annex-B -> AVCC, AVC config record, FLV tag bodies.

use serde::Deserialize;

pub const T_CONFIG: u8 = 0;
pub const T_VIDEO: u8 = 1;
pub const T_AUDIO: u8 = 2;
pub const T_STOP: u8 = 3;

#[derive(Deserialize, Clone, Debug)]
pub struct DestCfg {
    pub id: String,
    pub url: String,
    #[serde(default)]
    pub key: String,
}

#[derive(Deserialize, Clone, Debug)]
pub struct RecordCfg {
    pub path: String,
}

#[derive(Deserialize, Clone, Debug)]
pub struct VideoCfg {
    pub width: u32,
    pub height: u32,
    pub fps: f32,
}

#[derive(Deserialize, Clone, Debug)]
pub struct AudioCfg {
    #[serde(rename = "sampleRate")]
    pub sample_rate: u32,
    pub channels: u32,
    #[serde(rename = "ascHex")]
    pub asc_hex: String,
}

#[derive(Deserialize, Clone, Debug)]
pub struct Config {
    #[serde(default)]
    pub destinations: Vec<DestCfg>,
    pub record: Option<RecordCfg>,
    pub video: VideoCfg,
    pub audio: AudioCfg,
}

pub fn hex_decode(s: &str) -> Vec<u8> {
    (0..s.len() / 2)
        .filter_map(|i| u8::from_str_radix(&s[i * 2..i * 2 + 2], 16).ok())
        .collect()
}

/// Splits Annex-B data into NAL units (start codes removed, trailing zero bytes trimmed).
pub fn split_annexb(d: &[u8]) -> Vec<&[u8]> {
    let mut starts = Vec::new(); // (start-code position, payload position)
    let mut i = 0;
    while i + 3 <= d.len() {
        if d[i] == 0 && d[i + 1] == 0 && d[i + 2] == 1 {
            starts.push((i, i + 3));
            i += 3;
        } else {
            i += 1;
        }
    }
    let mut out = Vec::new();
    for (n, &(_, p)) in starts.iter().enumerate() {
        let end = starts.get(n + 1).map_or(d.len(), |s| s.0);
        let mut nal = &d[p..end];
        while let Some((&0, rest)) = nal.split_last() {
            nal = rest;
        }
        if !nal.is_empty() {
            out.push(nal);
        }
    }
    out
}

pub struct Avcc {
    pub data: Vec<u8>,
    pub sps: Option<Vec<u8>>,
    pub pps: Option<Vec<u8>>,
    pub idr: bool,
}

/// Annex-B access unit -> 4-byte length-prefixed NALUs. SPS/PPS/AUD are lifted out (they live in the config record).
pub fn annexb_to_avcc(d: &[u8]) -> Avcc {
    let mut r = Avcc { data: Vec::with_capacity(d.len()), sps: None, pps: None, idr: false };
    for nal in split_annexb(d) {
        match nal[0] & 0x1f {
            7 => r.sps = Some(nal.to_vec()),
            8 => r.pps = Some(nal.to_vec()),
            9 => {}
            t => {
                r.idr |= t == 5;
                r.data.extend_from_slice(&(nal.len() as u32).to_be_bytes());
                r.data.extend_from_slice(nal);
            }
        }
    }
    r
}

/// AVCDecoderConfigurationRecord (ISO 14496-15) with 4-byte NAL lengths.
pub fn avc_config_record(sps: &[u8], pps: &[u8]) -> Vec<u8> {
    let mut v = vec![1, sps[1], sps[2], sps[3], 0xFF, 0xE1];
    v.extend_from_slice(&(sps.len() as u16).to_be_bytes());
    v.extend_from_slice(sps);
    v.push(1);
    v.extend_from_slice(&(pps.len() as u16).to_be_bytes());
    v.extend_from_slice(pps);
    if matches!(sps[1], 100 | 110 | 122 | 144) {
        v.extend_from_slice(&[0xFD, 0xF8, 0xF8, 0]); // 4:2:0, 8-bit, no SPS-ext
    }
    v
}

/// FLV / RTMP video message body. `avc_type`: 0 = sequence header, 1 = NALUs (composition time 0).
pub fn video_tag(key: bool, avc_type: u8, data: &[u8]) -> Vec<u8> {
    let mut v = Vec::with_capacity(data.len() + 5);
    v.extend_from_slice(&[if key { 0x17 } else { 0x27 }, avc_type, 0, 0, 0]);
    v.extend_from_slice(data);
    v
}

/// FLV / RTMP audio message body: AAC, 44 kHz flag/16 bit/stereo (the header values are fixed for AAC). 0 = ASC, 1 = raw.
pub fn audio_tag(aac_type: u8, data: &[u8]) -> Vec<u8> {
    let mut v = Vec::with_capacity(data.len() + 2);
    v.extend_from_slice(&[0xAF, aac_type]);
    v.extend_from_slice(data);
    v
}

/// Frame header decode helper: [type][len BE u32] -> (type, len).
pub fn frame_header(h: &[u8; 5]) -> (u8, usize) {
    (h[0], u32::from_be_bytes([h[1], h[2], h[3], h[4]]) as usize)
}

#[cfg(test)]
mod tests {
    use super::*;

    const SPS: [u8; 4] = [0x67, 100, 0, 40];
    const PPS: [u8; 3] = [0x68, 0xEE, 0x3C];

    fn au() -> Vec<u8> {
        let mut d = vec![0, 0, 0, 1, 0x09, 0xF0]; // AUD
        d.extend_from_slice(&[0, 0, 0, 1]);
        d.extend_from_slice(&SPS);
        d.extend_from_slice(&[0, 0, 1]);
        d.extend_from_slice(&PPS);
        d.extend_from_slice(&[0, 0, 0, 1, 0x65, 1, 2, 3, 0]); // IDR with a stray trailing zero
        d
    }

    #[test]
    fn annexb_splits_and_converts() {
        let d = au();
        let nals = split_annexb(&d);
        assert_eq!(nals.len(), 4);
        let a = annexb_to_avcc(&au());
        assert!(a.idr);
        assert_eq!(a.sps.as_deref(), Some(&SPS[..]));
        assert_eq!(a.pps.as_deref(), Some(&PPS[..]));
        assert_eq!(a.data, vec![0, 0, 0, 4, 0x65, 1, 2, 3]);
    }

    #[test]
    fn non_idr_slice() {
        let a = annexb_to_avcc(&[0, 0, 1, 0x41, 9, 9]);
        assert!(!a.idr);
        assert_eq!(a.data, vec![0, 0, 0, 3, 0x41, 9, 9]);
    }

    #[test]
    fn config_record_layout() {
        let r = avc_config_record(&SPS, &PPS);
        assert_eq!(&r[..6], &[1, 100, 0, 40, 0xFF, 0xE1]);
        assert_eq!(&r[6..8], &[0, 4]);
        assert_eq!(&r[8..12], &SPS);
        assert_eq!(r[12], 1);
        assert_eq!(&r[13..15], &[0, 3]);
        assert_eq!(&r[15..18], &PPS);
        assert_eq!(&r[18..], &[0xFD, 0xF8, 0xF8, 0]); // High profile extension
        // Main profile has no extension.
        let m = avc_config_record(&[0x67, 77, 0, 40], &PPS);
        assert_eq!(m.len(), 18);
    }

    #[test]
    fn flv_tags() {
        assert_eq!(video_tag(true, 0, &[9]), vec![0x17, 0, 0, 0, 0, 9]);
        assert_eq!(video_tag(false, 1, &[1, 2]), vec![0x27, 1, 0, 0, 0, 1, 2]);
        assert_eq!(audio_tag(0, &[0x11, 0x90]), vec![0xAF, 0, 0x11, 0x90]);
        assert_eq!(audio_tag(1, &[7]), vec![0xAF, 1, 7]);
    }

    #[test]
    fn hex_and_header() {
        assert_eq!(hex_decode("1190"), vec![0x11, 0x90]);
        assert_eq!(frame_header(&[1, 0, 0, 1, 2]), (1, 258));
    }
}
