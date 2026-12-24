# Nội dung website

Sửa 2 file này, đừng sửa trực tiếp phần Projects / Apparel trong file `.html` (sẽ bị ghi đè):

- `projects.json`: dự án
- `products.json`: apparel

Sửa xong:

- Xem trên máy: chạy `node build.mjs`, rồi tải lại trang.
- Đưa lên web: `git add .`, `git commit`, `git push`. Vercel tự chạy `node build.mjs`.

Gõ sai (thiếu ảnh, trùng slug, sai JSON) thì build dừng, báo lỗi ở mục nào, và không đổi trang nào.

## Quy tắc chung

- Thứ tự trong file là thứ tự trên web.
- Chữ có thể viết một bản (`"MILO"`) hoặc hai ngôn ngữ (`{ "en": "Cap", "vi": "Nón" }`).
- Để trống (`""`) thì dòng đó không hiện.
- Ảnh bỏ vào thư mục `img/`, cạnh dài khoảng 2100px, tên không dấu, không khoảng trắng. Thay ảnh cùng tên cũng được, khách sẽ thấy ảnh mới.
- `slug` là tên trên đường link, ví dụ `project.html?p=rise-and-shine`. Đã chia sẻ link rồi thì đừng đổi.

## Dự án

| Trường | Ý nghĩa |
|---|---|
| `slug` | tên trên link: chữ thường không dấu, số, gạch ngang |
| `status` | `published` hiện, `soon` ô "Sắp ra mắt", `hidden` ẩn |
| `title` | tên dự án |
| `client`, `clientLogo` | khách hàng, logo ở trang chi tiết |
| `agency`, `location`, `date` | thông tin thêm |
| `summary` | đoạn giới thiệu |
| `cover` | ảnh bìa |
| `homeCover` | ảnh riêng ở trang chủ, trống thì dùng `cover` |
| `coverLogo` | logo trắng đè lên ảnh bìa |
| `placeholder` | chữ tạm ở trang chủ khi chưa có `location` và `date` |
| `gallery` | ảnh trong trang chi tiết, ảnh đầu nằm to nhất |

## Apparel

| Trường | Ý nghĩa |
|---|---|
| `slug` | như trên |
| `status` | `published` hoặc `hidden` |
| `showOnHome` | `true` thì hiện ở trang chủ |
| `name`, `price`, `description` | tên, giá, mô tả |
| `sizes` | ví dụ `["S", "M", "L"]`, trống `[]` thì ẩn phần size |
| `colours` | màu |
| `images` | ảnh, ảnh đầu là ảnh bìa |
