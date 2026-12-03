# LA-01 · Lean Manufacturing Awareness — Phiên bản ngành pin lithium

**Volty Line 3D**: Experience của Lean Academy (TTI Vietnam), **song ngữ Việt | Anh**. Captain Volty dẫn học viên đi một vòng chuyền pack pin 3D gồm bốn trạm: **Cấp cell đã grading → Hàn/lắp ráp pack → EOL test → Đóng gói**.

Khóa gồm hai phần, tổng khoảng 45 phút:

| Phần | Nội dung | Thời lượng | Điều kiện qua |
|---|---|---|---|
| **1 · Lý thuyết** | 7 mục theo G.T.V.T: Lean là gì, VA/NNVA/NVA, 5 nguyên lý, dòng giá trị pin (nhà máy cell → chuyền pack), Push/Pull + FIFO có hạn lưu kho, Jidoka + Perfection, tổng kết. Mỗi mục có thẻ bài, minh họa 3D và câu kiểm tra nhanh. | ~15 phút | Quiz lý thuyết 10 câu chấm trên server: đúng ≥ 8/10 (80%), bắt buộc đúng câu 2 (NNVA: không bỏ SOC/nhãn) và câu 10 (cell hỏng: dừng – cách ly – báo). Tối đa 3 lượt. Đạt mới mở Phần 2. |
| **2 · Mô phỏng tình huống** | Đơn 50 pack: Mở đầu, 5 bài theo 5 nguyên lý, vòng V1 (lô) và V2 (tín hiệu), tình huống cell rơi. | ~30 phút | Đánh giá cuối khóa 6 câu: đúng ≥ 5/6, bắt buộc câu 3 và 4. |

Hoàn thành LA-01 khi đạt cả hai bài.

**Phần 1 dùng hình minh họa động 2D, không dùng 3D** (khung 3D tạm dừng để máy nhẹ hơn). Mỗi thẻ bài có một hình riêng (13 hình SVG + CSS animation trong `js/visuals.js`, `visuals.css`), có nút ↻ Xem lại. Trên điện thoại, chạm vào hình để phóng to và vuốt ngang. Khi bật giảm chuyển động, hình dừng ở trạng thái tĩnh đủ nghĩa.

Mỗi thẻ được viết theo góc nhìn người tự học:
- 🎯 **Mục tiêu** của mục ngay đầu trang.
- **Một ý chính** in đậm, tối đa 3 gạch đầu dòng ngắn.
- 💡 **Ví dụ đời thường** (tô phở, dây an toàn, quầy buffet, tủ lạnh, đèn cảnh báo trên xe).
- 🔋 **Trên chuyền của mình**: liên hệ trực tiếp với chuyền pack.
- **Từ khóa** bấm để xem nghĩa (VA, NNVA, Kanban, Jidoka, Formation, Aging…).

Câu kiểm tra nhanh có ba dạng: chọn đáp án, phân loại 6 việc vào 3 rổ VA/NNVA/NVA, và sắp đúng thứ tự 5 nguyên lý. Phải xem hết các thẻ của mục thì câu hỏi mới mở.

- **Nội dung** lấy từ bản thiết kế "LA01 Lean cho ngành pin lithium" (5 nguyên lý, 30 phút, 6 câu, đạt 5/6 và bắt buộc đúng câu 3 + 4).
- **Hướng TIMWOOD Fly:** nhân vật Captain Volty, chế độ lớp học có Captain đồng bộ, học viên check-in bằng Member ID tự chọn, dùng tốt trên điện thoại.
- **Hướng ESP32 Labs:** là một Experience tĩnh đặt dưới `/exp/la01/`. Engine mô phỏng viết thuần logic, có unit test. Có `manifest.json`, `progress-bridge` (sự kiện E0) và quiz chấm trên server (E1).

## Captain Volty · hướng dẫn viên trên màn hình

Mascot mới (27 tư thế, ảnh nền trong suốt trong `exp/la01/assets/volty/`) đóng vai giảng viên:

- **Dẫn đường theo thứ tự:** lần đầu vào mỗi mục, Volty đi lần lượt tới từng điểm và giải thích. Ở Phần 1: hình minh họa → mục tiêu → thẻ bài → nút cần bấm. Ở Phần 2: chuyền 3D → (bốn trạm) → chỗ cần làm. Học viên bấm **Tiếp ›** hoặc **Bỏ qua**, hoặc bấm bất kỳ đâu để tự làm.
- **Khi học viên không biết bấm gì:** sau 15 giây không thao tác, Volty tự đi tới đúng chỗ cần bấm tiếp theo, chỉ tay và làm nó sáng viền vàng. Volty chỉ chỉ chỗ thao tác, không lộ đáp án. Nút **Hỏi Volty** (hoặc phím `H`) gọi ngay. Sau 40 giây Volty "mệt", sau 60 giây ngủ, chạm vào màn hình là dậy.
- **Phản ứng theo kết quả:** đúng → giơ ngón cái/nháy mắt; đúng hết → ăn mừng; sai → lo lắng; chọn đáp án không an toàn → giơ tay "Dừng"; cell rơi → ngạc nhiên; đạt Phần 1 → "bốc lửa"; đạt cuối khóa → mũ tốt nghiệp.
- **Trang phục theo bài:** kính lúp (Giá trị), bóng đèn (5 nguyên lý), laptop (Dòng giá trị), bảng biểu đồ (Đẩy/Kéo), tay "Dừng" + khiên (Jidoka), loa (mở đầu Phần 2), áo phản quang (Bài 4), bánh răng (Cải tiến), mũ Captain ở màn mở đầu.
- **Điện thoại:** Volty đứng cố định ở góc trái, chỗ cần bấm sáng viền vàng và được cuộn tới.
- Chế độ Captain (trainer) tắt hướng dẫn để không che màn hình trình chiếu.
- Cảnh 3D ở Phần 2 không có mascot: Volty chỉ xuất hiện ở lớp hướng dẫn 2D để không che chuyền.

## Song ngữ Việt | Anh

Học viên bấm nút **VI | EN** ở màn hình vào học hoặc trên thanh trên cùng. Cả khóa đổi ngôn ngữ ngay, **không mất tiến độ**: bài đang học, kết quả câu hỏi, vòng mô phỏng và bài kiểm tra giữ nguyên.

| Phần | Đổi theo ngôn ngữ |
|---|---|
| Giao diện, nút, thông báo, lời dẫn của Captain Volty | ✓ |
| Thẻ bài lý thuyết, câu kiểm tra nhanh, phản hồi, callout ngành pin | ✓ (`content/*.en.json`) |
| 13 hình minh họa động Phần 1, nhãn trên chuyền 3D | ✓ |
| Bài kiểm tra lý thuyết và cuối khóa (đề, đáp án, giải thích) | ✓ (`i18n.en` trong file quiz phía server) |

**Ngôn ngữ mở đầu:** tham số `?lang=en` (Lean Academy truyền khi mở khóa) → lựa chọn lần trước của học viên → mặc định tiếng Việt.

**Quy tắc để hai ngôn ngữ luôn chấm giống nhau:**
- Tiếng Việt là bản gốc. Bản tiếng Anh chỉ dịch chữ; id, đáp án, ngưỡng đạt, câu bắt buộc **không** dịch.
- Quiz chỉ có **một** bộ đáp án: `server/quiz-*.json` chứa bản Việt và khối `i18n.en`. Server nhận `lang` khi phát đề và khi chấm; giải thích trả về cả hai ngôn ngữ (`explainI18n`), nên học viên đổi ngôn ngữ sau khi nộp bài vẫn đọc được.
- `test/i18n.test.js` kiểm tra file tiếng Anh có đúng cấu trúc, id, đáp án như bản Việt, không sót chữ tiếng Việt, và chấm điểm hai ngôn ngữ cho cùng kết quả.

**Sửa hoặc thêm nội dung:** sửa bản Việt, sửa câu tương ứng trong bản Anh (`la01.en.json`, `la01.theory.en.json`, khối `i18n.en` của quiz), rồi chạy `npm test` và `node scripts/build-practice.js`. Chữ giao diện nằm cạnh chỗ dùng dạng `L('tiếng Việt', 'English')`; chữ trong `index.html` nằm ở bảng `DICT` của `js/i18n.js`.

## Deploy lên Vercel

Đã cấu hình sẵn (`vercel.json`, `api/index.js`, `scripts/build-vercel.js`). Xem hướng dẫn từng bước trong **DEPLOY-VERCEL.md**.

## Chạy thử

```bash
node -v          # cần Node >= 18, không cần cài package nào
npm test         # 25 test: mô phỏng, chấm quiz, song ngữ VI | EN, API (bộ nhớ + Redis), hàm Vercel, bản build không lộ đáp án
npm start        # http://localhost:8080
```

| Đường dẫn | Dùng để |
|---|---|
| `/exp/la01/` | Màn hình chọn chế độ: Tự học · Vào lớp · Captain (trainer) |
| `/exp/la01/?room=LAK-42` | Link học viên vào lớp, mã lớp được điền sẵn |
| `/exp/la01/?lang=en` | Mở thẳng bằng tiếng Anh |
| `/shell/` | Mô phỏng Lean Academy: cấp launch-context, chọn VI/EN, nhúng Experience trong iframe, xem sổ sự kiện E0/E1 |

**Lớp học:**
1. Trainer chọn **Captain** để tạo mã lớp, ví dụ `LAK-42`.
2. Học viên mở link (hoặc nhập mã) bằng điện thoại.
3. Khi Captain chuyển bài, cả lớp chuyển theo. Học viên không vượt được bài Captain chưa mở.
4. Nút **Chạy mô phỏng cho cả lớp** cho mọi máy cùng chạy vòng 1.
5. Bảng Captain hiển thị ai đang online, đang ở bài nào và tỷ lệ đúng/sai của từng câu.

Phím tắt:
- `1`–`4`: chọn đáp án hoặc hành động.
- `V`: chuyển 3D ↔ 2D.
- `C`: mở hoặc đóng bảng Captain.
- Nút ◐: giảm chuyển động.



