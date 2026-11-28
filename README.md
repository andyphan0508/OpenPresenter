# OpenPresenter

Phần mềm trình chiếu thờ phượng miễn phí, mã nguồn mở, dành cho Hội Thánh Việt Nam — lấy cảm hứng từ ProPresenter. Thư viện Thánh Ca, Kinh Thánh 1925, chương trình tuần, nhiều màn hình chiếu, màn hình sân khấu, Blackmagic, điều khiển từ xa.

Tính năng và lịch sử phát hành: [CHANGELOG.md](CHANGELOG.md).

## Cài đặt

Tải file `.dmg` ở trang Releases (macOS 12 trở lên). Bản chưa ký số: lần đầu mở, chuột phải vào app → **Open**.

## Phát triển

```bash
npm install
npm run dev          # chạy app ở chế độ phát triển
npm run check        # kiểm tra logic
npm run dist:mac     # đóng gói DMG (arm64 + x64) vào dist/
```

- Electron 43, React 18, zustand, Tailwind, electron-vite.
- Blackmagic (tuỳ chọn): `npm run setup:blackmagic` sau khi cài Blackmagic Desktop Video.
- Lời bài hát Thánh Ca không nằm trong mã nguồn (bản quyền) — app tải từ trang chính thức khi cài.

## Giấy phép

[MIT](LICENSE). Bảng mã VNI / TCVN3 lấy từ [duydev/vietnamese-conversion](https://github.com/duydev/vietnamese-conversion) (MIT). Kinh Thánh Việt Ngữ 1925 và KJV thuộc phạm vi công cộng.
