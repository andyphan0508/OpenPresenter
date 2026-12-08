# Nhật ký phát hành

## v1.2.0 — 08/12/2026

### Giao diện mới
- Một bố cục chính duy nhất: thanh công cụ icon + nhãn, cột trái gộp Thư viện / Chương trình, khung live có thanh xoá lớp dọc. Bỏ bố cục Pro6.
- "Chế độ đơn giản" cho người vận hành một mình: ẩn Reflow, Thêm, Kinh Thánh / Themes / OCR và các tab ít dùng.
- Menu hệ thống đầy đủ: Tệp, Sửa, Xem, Trình chiếu, Công cụ, Cửa sổ, Trợ giúp.

### Tiếng Anh
- Cài đặt → Chung → Ngôn ngữ: Tiếng Việt / English. Đổi là áp dụng ngay cho toàn bộ app, menu và màn hình sân khấu. Nội dung slide, lời bài hát, tên đoạn (Câu, ĐK) không bị dịch.

### Nhập văn bản từ clipboard
- Tệp → "Nhập văn bản từ clipboard…" (cũng có trong menu Thêm và nút Nhập của thư viện): dán lời bài hát, không cần gõ `[ ]`.
- Chia slide theo số dòng, theo đoạn (dòng trống) hoặc theo ký tự phân cách (mặc định `//`). Tự nhận tên đoạn (Verse 1, ĐK:, Câu 2…), chọn theme, xem trước từng slide.
- Nhập thành bài hát mới trong thư viện và/hoặc thêm thẳng vào chương trình đang mở.

### Cửa sổ Cài đặt riêng
- Cài đặt mở trong cửa sổ riêng với thanh icon: Chung, Màn hình, Themes, Blackmagic, Điều khiển từ xa, MIDI, Hiệu năng, Cập nhật.
- Quản lý Themes ngay trong Cài đặt: theme mặc định cho bài hát và Kinh Thánh, thư mục, tạo / sửa / xoá theme.

### Thư viện media
- Ô media luôn vuông, kéo thanh trượt để phóng to / thu nhỏ đều; ảnh và video hiện trọn khung. Ô âm thanh có tên. Cỡ ô được ghi nhớ.

### Cập nhật
- Tự kiểm tra bản mới trên GitHub khi mở app và mỗi 6 giờ (tắt được trong Cài đặt → Cập nhật). Nút Thông báo có chấm đỏ khi có bản mới; bấm để tải bản cài về và mở.

### Phát trực tiếp (thử nghiệm, chỉ máy Mac Apple Silicon)
- Nút "Live": phát thẳng lên YouTube / Facebook (RTMP/RTMPS), nhiều nơi cùng lúc, tự kết nối lại khi rớt mạng; ghi hình MP4 song song.
- Chọn chất lượng 1080p / 720p / 480p và nguồn âm thanh (micro hoặc mixer cắm vào máy). Khoá stream được lưu mã hoá trong máy.

## v1.1.0 — 03/12/2026

### Playlist âm thanh
- Khung "Âm thanh" riêng dưới khung xem trước (cả giao diện Pro7 và Pro6): đèn trạng thái, ⏮ ⏯ ⏹ ⏭, tua, âm lượng, lặp (tắt / cả list / một bài).
- Nhiều playlist; thêm bài bằng cách kéo từ thư viện media hoặc Finder, nút "Thêm bài…", hoặc chuột phải media → "Thêm vào playlist".
- Tự chuyển bài khi hết. Phát song song với video nền; F3 không tắt nhạc, F1 dừng hết.
- Cue âm thanh của slide chen ngang playlist; bấm ▶ để quay lại đúng bài đang dở.

### Themes
- Tạo theme mới, xếp theme vào thư mục (kéo-thả), tìm kiếm không dấu.
- Chuột phải theme: đổi tên, nhân bản, chuyển thư mục, đặt mặc định.
- Ô chọn theme nhóm theo thư mục. Không xoá được theme có sẵn hoặc theme mặc định; xoá theme thì slide vẫn giữ hình thức.

### Font
- Bộ chọn font mới dùng font cài trên máy: tìm kiếm, xem trước chữ tiếng Việt, nhóm font gần đây.

### Stack slide
- Nút "+" thêm slide vào cuối stack; chuột phải slide → "Thêm slide sau slide này" / "Thêm stack mới sau stack này".
- Nhấp đúp tên stack để đổi tên.
- Thu gọn / mở rộng từng stack, "Thu gọn tất cả", "Thu gọn các stack khác". Stack có slide đang chiếu tự mở ra.

### Hiệu năng (máy yếu, chỉ có iGPU)
- Tự nhận ra video máy không giải mã được bằng phần cứng (ví dụ AV1 4K) và gắn nhãn "⚡ Nặng".
- Chuột phải → "Tối ưu cho máy yếu (H.264 1080p)": chuyển ngay trong app, slide và theme tự trỏ sang bản mới, có "Khôi phục bản gốc". Thử trên máy M1: CPU giảm từ ~106% xuống ~5%.
- Cài đặt → "Hiệu năng": trạng thái GPU và giải mã phần cứng, "Tối ưu tất cả", tuỳ chọn bỏ qua danh sách chặn GPU cho máy cũ.

## v1.0.2 — 02/12/2026

### Màn hình chiếu
- Màn hình chiếu và màn hình sân khấu giờ phủ kín toàn màn hình, che cả menu bar và Dock của macOS, không còn góc bo tròn.
- Khi màn hình chiếu phủ lên chính màn hình điều khiển (chỉ có một màn hình), bấm Esc để đóng. Chiếu ra màn hình ngoài thì Esc không có tác dụng, tránh tắt nhầm.

## v1.0.1 — 02/12/2026

### Âm thanh
- Thư viện media nhận file âm thanh (mp3, m4a, aac, wav, ogg, flac): kéo từ Finder vào hoặc bấm "Thêm". Mục lọc "Âm thanh" riêng.
- Slide âm thanh: kéo file âm thanh vào lưới slide để tạo slide; chiếu slide đó là phát nhạc. Nhạc vẫn phát tiếp khi chuyển sang slide khác.
- Cue "Phát âm thanh" cho bất kỳ slide nào (chuột phải → Thêm cue, hoặc kéo âm thanh thả lên slide).
- Thanh điều khiển dưới khung xem trước: phát/tạm dừng, phát lại, tua, thời gian còn lại, lặp, âm lượng, dừng.
- Nút "Âm thanh" trên thanh xoá và F1 (Xoá hết) dừng nhạc bằng cách giảm dần âm lượng, không cắt đột ngột. Có lệnh MIDI "Dừng âm thanh".
- Chỉ cửa sổ điều khiển phát tiếng; màn hình chiếu và sân khấu không phát.

### Video lặp
- Video trong thư viện media mặc định tự lặp.
- Nút "Lặp lại" dưới khung xem trước dùng được với mọi video đang chiếu: lớp media, nền slide, nền theme, bài chiếu từ thư viện.
- Chuột phải slide → Nền → "Lặp lại video".

## v1.0a (1.0.0-alpha) — 28/11/2026

Bản phát hành thử nghiệm đầu tiên của OpenPresenter: phần mềm trình chiếu thờ phượng miễn phí, mã nguồn mở, dành cho Hội Thánh Việt Nam, lấy cảm hứng từ ProPresenter.

> **Bản alpha.** Còn có thể có lỗi: hãy chạy thử trước giờ nhóm.

### Trình chiếu
- Hai kiểu giao diện, chuyển qua lại trong Cài đặt: kiểu ProPresenter 7 và kiểu ProPresenter 6 (thư viện, chương trình, xem trước xếp bên trái).
- Bấm một slide là chiếu ngay. ← → chuyển slide, phím tắt A–Z cho từng slide, gõ số rồi Enter để nhảy tới slide.
- Chiếu thẳng bài hát từ thư viện, không cần thêm vào chương trình.
- Các lớp xoá riêng: F1 xoá hết, F2 chữ, F3 nền, F4 props, F5 tin nhắn, F6 logo.
- Hiệu ứng chuyển cảnh, tự chuyển slide theo giây, slide tắt (bỏ qua khi chiếu), cue (xoá lớp, bật media, hẹn giờ, tin nhắn).
- An toàn khi chiếu: không xoá hay cắt được slide đang chiếu; menu chuột phải không làm đổi màn hình.

### Nội dung
- Thư viện bài hát: Thánh Ca HTTLVN (tải từ trang chính thức khi cài, lời không đóng gói sẵn), thứ tự hát, song ngữ, nhập/xuất OpenLyrics.
- Kinh Thánh Việt Ngữ 1925 và KJV có sẵn.
- Chương trình tuần: đồng bộ từ trang quản lý, tự ghép bài theo số.
- Sửa hàng loạt, tìm & thay thế, Reflow lời theo đoạn, hoàn tác/làm lại (⌘Z / ⇧⌘Z).
- Nhập PowerPoint (.pptx), kể cả font VNI / TCVN3.
- OCR: đọc chữ từ ảnh bằng AI, sửa rồi đưa vào slide.
- Thư viện media kiểu Pro6: Nền / Tiền cảnh, 8 thẻ màu đổi tên được, kéo file từ Finder vào.
- Menu chuột phải và kéo-thả ở lưới slide, chương trình, thư viện bài hát, media. Kéo media vào lưới để tạo slide mới.

### Ngõ ra
- Nhiều màn hình chiếu; màn hình sân khấu cho ban hát (slide đang chiếu, slide kế, đồng hồ, hẹn giờ, tin nhắn sân khấu).
- Blackmagic DeckLink / UltraStudio: Fill + Key, luma, chroma (cần driver Desktop Video).
- Trang chữ cho OBS (lower-third), điều khiển từ xa qua điện thoại trong mạng LAN (có mã PIN), MIDI.

### Hiệu năng
- Ô slide có nền video dùng ảnh tĩnh, chỉ màn hình chiếu mới phát video. Thử với 153 slide: từ 155 trình phát video xuống còn 1, cuộn nhanh gấp khoảng 3–4 lần trên máy chậm.
- Công tắc "Hiệu ứng giao diện" trong Cài đặt: tắt để máy yếu chạy nhẹ hơn. Máy có 4 nhân CPU trở xuống mặc định tắt.

### Yêu cầu hệ thống
- macOS 12 Monterey trở lên, chip Apple (M1 trở lên) hoặc Intel.
- Blackmagic: chỉ có trên bản chip Apple, cần cài Blackmagic Desktop Video.

### Cài đặt
1. Mở file `OpenPresenter-1.0.0-alpha-arm64.dmg` (chip Apple) hoặc `OpenPresenter-1.0.0-alpha.dmg` (Intel), kéo OpenPresenter vào Applications.
2. Bản này chưa được ký số. Lần đầu mở, macOS sẽ chặn: chuột phải vào app, chọn **Open**, rồi chọn **Open** lần nữa.

### Hạn chế đã biết
- Chưa có bản Windows (cần build trên máy Windows / CI).
- Bản Intel chưa hỗ trợ Blackmagic.
- Chưa cảnh báo khi file media bị xoá hoặc di chuyển khỏi máy.
- Hộp thoại mở/lưu file mặc định mở thư mục Downloads.
- Dữ liệu lưu ở `~/Library/Application Support/`. Bản cài đặt và bản chạy từ mã nguồn có thể dùng hai thư mục dữ liệu khác nhau.
