# Deploy LA-01 lên Vercel

Dự án đã cấu hình sẵn cho Vercel. Không cần cài thư viện, không cần quyền admin trên máy Windows.

**Sau khi deploy:**
- Trang khóa học: `https://<tên-dự-án>.vercel.app/`. Trang này tự chuyển tới `/exp/la01/`.
- Mở thẳng bằng tiếng Anh: thêm `?lang=en` vào cuối đường dẫn.
- Kiểm tra API: `https://<tên-dự-án>.vercel.app/api/la01/health`.

## Vercel chạy những gì

| Thành phần | Trên Vercel |
|---|---|
| Khóa học (HTML, JS, 3D, hình, nội dung VI/EN) | File tĩnh, sinh ra trong thư mục `public/` khi build |
| Đề quiz không đáp án, chấm điểm E1 | Vercel Function `api/index.js`, dùng chung mã với `server/core.js` |
| Đáp án quiz (`server/*.json`) | Chỉ Function đọc được. **Không** công khai thành file tĩnh. |
| File luyện tập có đáp án (`*.practice.json`) | Không upload (`.vercelignore`) |
| Chế độ lớp học (Captain + học viên) | Chỉ bật khi nối Upstash Redis (xem mục 3) |

## 1. Cách A: GitHub + Vercel (khuyên dùng, làm hoàn toàn trên trình duyệt)

1. Giải nén `la01-battery.zip`.
2. Trên GitHub, tạo repo **Private**, ví dụ `la01-battery`.
3. Upload code lên repo:
   - Chọn **Add file → Upload files**.
   - Kéo **toàn bộ nội dung bên trong** thư mục `la01-battery` vào. Dự án có khoảng 70 file, dưới giới hạn 100 file mỗi lần upload của GitHub.
   - Bấm **Commit**.
4. Vào https://vercel.com/new và đăng nhập bằng GitHub.
5. Chọn **Import** repo `la01-battery`. Vercel tự đọc `vercel.json`:
   - Framework: **Other**
   - Build Command: `node scripts/build-vercel.js`
   - Output Directory: `public`

   Không cần sửa gì, bấm **Deploy**.
6. Sau khoảng 1 phút, mở `https://<tên-dự-án>.vercel.app/api/la01/health`. Kết quả đúng:
   ```json
   {"ok":true,"classroom":false,"store":"memory"}
   ```

Từ đây, mỗi lần sửa code trên GitHub, Vercel tự deploy lại.

## 2. Cách B: Vercel CLI (cần Node.js trên máy, không cần quyền admin)

Mở terminal trong thư mục `la01-battery` rồi chạy:

```bash
npx vercel login        # đăng nhập qua trình duyệt
npx vercel              # bản preview: lần đầu trả lời các câu hỏi, giữ mặc định
npx vercel --prod       # bản chính thức
```

## 3. Bật chế độ lớp học (không bắt buộc)

Lớp học cần một kho dữ liệu dùng chung. Lý do: mỗi request trên Vercel có thể chạy ở một máy khác nhau, nên không giữ được trạng thái lớp trong bộ nhớ.

**Cách bật:**
1. Vào Vercel → dự án → **Storage** (hoặc **Marketplace**) → **Upstash for Redis** → **Create**.
2. Nối Redis với dự án. Vercel tự thêm biến môi trường `KV_REST_API_URL` và `KV_REST_API_TOKEN`. Code cũng nhận cặp `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.
3. Chọn **Deployments → Redeploy**.
4. Mở lại `/api/la01/health`. Kết quả đúng: `"classroom":true,"store":"redis"`.

**Khi có Redis, server còn làm thêm:**
- Giới hạn 3 lượt làm bài được giữ chắc chắn giữa các lần truy cập.
- Nhật ký sự kiện E0/E1 được lưu lại.

**Chi phí ước tính:** một lớp 20 học viên học 45 phút tốn khoảng 60.000 lệnh Redis. Gói miễn phí của Upstash đủ cho vài lớp mỗi tháng; nhiều hơn thì dùng gói trả theo dung lượng.

> ⚠️ **Lưu ý chính sách dữ liệu của công ty: dữ liệu không được lưu trên cloud.**
>
> Bật Redis nghĩa là Member ID, tên hiển thị, câu trả lời trong lớp và số lượt làm bài được lưu trên Upstash (cloud). Nếu chính sách áp dụng cho dữ liệu này:
> - Dùng Vercel **không có Redis**, chỉ cho tự học. Server chỉ chấm điểm, không lưu gì lâu dài.
> - Chạy lớp học bằng server nội bộ (`npm start`, xem README), đưa ra ngoài qua Cloudflare Tunnel như các app khác.

## 4. Kiểm tra sau khi deploy

Làm lần lượt:
1. Mở `/`: trang phải chuyển tới `/exp/la01/`.
2. Bấm **EN**: giao diện chuyển sang tiếng Anh.
3. Tự học → làm hết lý thuyết → bài kiểm tra 10 câu. Bài kiểm tra **không** được có dòng "Chế độ luyện tập" (đó là dấu hiệu server chấm điểm đang hoạt động).
4. Mở `/server/quiz-la01.json` và `/exp/la01/content/quiz.practice.json`: cả hai phải trả về **404** (đáp án không bị lộ).
5. Nếu đã bật Redis: mở tab Captain trên máy tính và tab học viên trên điện thoại, thử vào cùng một lớp.

## 5. Tên miền riêng (tùy chọn)

**Gắn tên miền:** Vercel → **Settings → Domains** → thêm tên miền, ví dụ `la01.<tên-miền>`, rồi tạo bản ghi CNAME trỏ tới `cname.vercel-dns.com` trên Cloudflare. Bản ghi để chế độ **DNS only** (mây xám).

**Lưu ý trong mạng công ty:** mạng nội bộ có bộ lọc DNS. Tên miền mới hoặc chưa được phân loại có thể bị chặn. Nên thử truy cập từ mạng công ty trước khi gửi link cho học viên.

## 6. Gắn với Lean Academy

Trong Lean Academy, mở khóa bằng `https://<tên-dự-án>.vercel.app/exp/la01/` kèm các tham số `session_id`, `learner`, `name`, `lang`.
- Nếu API của Lean Academy ở tên miền khác, thêm `api=<địa chỉ API>`.
- Khóa gửi sự kiện E0 qua `postMessage` cho trang cha.

Chi tiết xem phần **Tích hợp Lean Academy** trong README.
