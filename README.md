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

## Cấu trúc

```
exp/la01/                 ← phần deploy tĩnh vào Lean Academy
  index.html, styles.css
  manifest.json           ← hợp đồng Experience v1: events, max_values, assurance_max = E0
  content/la01.theory.vi.json ← Phần 1 · Lý thuyết: thẻ bài, câu kiểm tra nhanh, nhãn 3D
  content/la01.vi.json    ← Phần 2 · Mô phỏng: lời dẫn, lựa chọn, phản hồi, callout
  content/*.en.json       ← bản tiếng Anh, cùng cấu trúc và id
  js/i18n.js              ← chọn ngôn ngữ, nút VI | EN, chữ tĩnh của index.html
  content/*.practice.json ← CHỈ cho chế độ luyện tập offline (có đáp án) — KHÔNG deploy
  js/sim.js               ← engine mô phỏng thuần logic (dùng chung trình duyệt / server / test)
  js/scene3d.js           ← cảnh 3D three.js + Captain Volty (Phần 2)
  js/visuals.js, visuals.css ← 13 hình minh họa động 2D cho Phần 1 + kiểu dáng Volty hướng dẫn
  js/guide.js             ← Captain Volty dẫn đường, gợi ý khi học viên đứng yên, phản ứng theo kết quả
  assets/volty/*.webp     ← 27 tư thế mascot
  js/main.js              ← luồng bài học, lớp học, quiz
  js/bridge.js            ← progress-bridge: localStorage + postMessage pa.event (E0)
  js/sync.js              ← client API + polling phòng học
  js/grade.js             ← chấm quiz (server dùng; client chỉ dùng khi luyện tập)
  vendor/                 ← three.js r170 (MIT) đặt sẵn, không gọi CDN
api/index.js              ← Vercel Function: mọi /api/* → server/core.js
vercel.json, .vercelignore
scripts/build-vercel.js   ← tạo public/ (chỉ phần công khai, không có đáp án)
server/
  core.js                 ← API dùng chung cho dev-server và Vercel
  store.js                ← lưu trạng thái: bộ nhớ hoặc Upstash Redis
  dev-server.js           ← server chạy nội bộ (npm start), không phụ thuộc package nào
  quiz-la01-theory.json   ← quiz lý thuyết 10 câu + đáp án (chỉ nằm phía server)
  quiz-la01.json          ← đánh giá cuối khóa 6 câu + đáp án
shell/index.html          ← shell Lean Academy để thử tích hợp
test/*.test.js            ← mô phỏng, chấm quiz, song ngữ
```

## Tích hợp Lean Academy

| Mức | Từ đâu | Ví dụ |
|---|---|---|
| **E0** (tự khai) | Experience gửi `postMessage({type:"pa.event", session_id, event, payload})`; shell kiểm tra `event.origin` rồi gọi `POST /api/experiences/callback` | `lesson.completed`, `sim.run`, `decision.made`, `experience.completed` |
| **E1** (server chấm) | `GET /api/la01/quiz?part=theory|final` trả đề **không có đáp án**; `POST /api/la01/quiz/grade` với `part` chấm trên server, tối đa 3 lượt mỗi bài | `quiz.graded` (theory 8/10, final 5/6) |
| **E2** (có người chứng kiến) | Ngoài phạm vi khóa Awareness | — |

Server tham chiếu đã kiểm tra các trường hợp sau (lỗi trả về kèm theo):

| Trường hợp | Kết quả |
|---|---|
| Session không tồn tại | `NOT_FOUND` |
| Giá trị vượt `max_values` (ví dụ `packed: 999`) | `VALIDATION_ERROR` |
| `experience.completed` gửi trước `min_duration_seconds` (300 s) | Bị từ chối |
| Dùng lại session đã COMPLETED | `STATE_CONFLICT` |

Trong production, các route `/api/experiences/*`, `/api/la01/quiz*` và `/api/la01/rooms*` chuyển vào Lean Academy API (PostgreSQL thay cho bộ nhớ). Outbox sang OpCertMS chỉ đẩy sự kiện E1.

**Khi deploy:**
- Chỉ copy `exp/la01/`.
- Xóa `content/quiz.practice.json` và `content/quiz-theory.practice.json` vì chứa đáp án. Server tham chiếu đã chặn các file này.
- Truyền `?api=` nếu API khác origin.

## Kiểm tra nghiệm thu đã chạy

**Số liệu mô phỏng:**

| Vòng | Sẵn sàng giao | Còn chờ | Khoảng thiếu đầu vào |
|---|---|---|---|
| V1 · bàn giao lô 30 pack | 40/50 | 20 pack | 2 |
| V2 · theo tín hiệu | 50/50 | 0 | 0 |
| Đánh giá (Chuyền B) | 32/40 | 16 pack | 2 |

Cả ba vòng có unit test.

**Tình huống cell rơi lúc 09:30:** chọn cấp tiếp luôn bị chặn và không làm thay đổi trạng thái chuyền. Chỉ "Dừng – cách ly – báo Line Leader" được chấp nhận.

**Đã chạy trên trình duyệt headless:**
- Desktop 1440×860: toàn bộ luồng tự học.
- Điện thoại 390×844: lớp học đồng bộ giữa Captain và học viên.
- Shell: nhúng Experience trong iframe và ghi sự kiện E0/E1.

**Trên điện thoại:**
- Luôn có sơ đồ trạm dạng chữ bên dưới khung 3D.
- Trạng thái thể hiện bằng chữ kèm màu, không chỉ bằng màu.
- Máy không có WebGL tự chuyển sang 2D.

## Cần TTI xác nhận trước khi phát hành

- **Số liệu chuyền:** cycle time và năng lực thật (hiện là số giả lập: 15 pack lắp ráp và 10 pack đóng gói mỗi 10 phút).
- **Quy trình:** tên vai trò, SOP báo bất thường, thùng cách ly, ngưỡng hạn lưu kho cell.
- **Đóng gói:** quy cách SOC và nhãn đóng gói do bộ phận xuất hàng/EHS duyệt. Nhãn trong 3D chỉ là hình tượng trưng, không phải bản sao nhãn quy định.
- **Callout ngành pin:** nguồn và mức tin cậy ghi trong `content/la01.vi.json`; số liệu CATL là tuyên bố của doanh nghiệp.
- **Bản tiếng Anh:** nhờ người dùng tiếng Anh tại TTI (QA/EHS hoặc khách hàng nội bộ) đọc duyệt thuật ngữ, nhất là tên trạm, SOP báo bất thường và quy cách nhãn/SOC.
