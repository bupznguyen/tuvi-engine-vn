# Lớp lịch Việt Nam cho an sao — bước 1

[![CI](https://github.com/bupznguyen/tuvi-engine-vn/actions/workflows/ci.yml/badge.svg)](https://github.com/bupznguyen/tuvi-engine-vn/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](./LICENSE)

Ngày thực hiện: 28/10/2026. Trạng thái: bản nghiên cứu chạy cục bộ, chưa gắn vào website.

## Đã hoàn thành ở bước này

- `calendar.cjs`: lịch dân sự cố định UTC+7, đổi dương → âm và âm → dương; kiểm tra tháng nhuận có thật và ngày hợp lệ; độ dài tháng lấy từ lịch Việt Nam.
- Dải hỗ trợ: ngày dương lịch 01/01/1924–31/12/2100. Đây là cách tính lịch UTC+7 nhất quán cho sản phẩm, không tái dựng mọi thay đổi múi giờ/lịch pháp lịch sử từng vùng Việt Nam.
- Năm Can Chi đổi ở Tết âm lịch. Tháng Can Chi ở bước này theo tháng âm dân sự, tháng nhuận giữ cùng số tháng; không hỗ trợ mốc tiết khí/Lập Xuân trong adapter này.
- `iztro-adapter.cjs`: dùng riêng một bộ nạp module cho iztro 2.6.2 và thay lớp `lunar-lite` cùng bộ kiểm tra ngày âm bằng lịch Việt Nam. Không sửa node_modules, không đổi require cache chung, không sửa engine gốc.
- Kết quả trả về là bản chụp dữ liệu nghiên cứu, không mở chức năng vận hạn như thể đã nghiệm thu. Sao chưa được đối chiếu độc lập.

Đầu vào bắt buộc là chuỗi ngày dân sự có năm–tháng–ngày rõ ràng; không tự suy ngày từ Date của máy hoặc từ múi giờ trình duyệt. Chọn múi giờ của hệ điều hành không làm thay đổi kết quả của cùng chuỗi ngày.

## Kiểm tra

Chạy:

```powershell
npm install
npm test
```

Kết quả chi tiết được lưu ở `test-results.json`:

- 27 mốc tháng âm 1984–1985 đối chiếu với tài liệu lịch của Hồ Ngọc Đức.
- 64.649 ngày dương lịch trong toàn dải hỗ trợ được đổi âm rồi đổi ngược, khớp ngày gốc.
- 177 năm được kiểm tra có 12 hoặc 13 tháng; mỗi tháng 29 hoặc 30 ngày, các tháng thường xuất hiện đúng một lần.
- 240 ca tích hợp lịch mới vào bộ an sao: 10 ngày × 12 chỉ số giờ được phép × 2 bảng giới tính. Kiểm tra dữ liệu âm lịch nội bộ, 12 cung và 14 chính tinh không trùng.
- Bản gốc iztro vẫn giữ kết quả lịch riêng sau khi chạy adapter; xác nhận không bị sửa ngầm.
- Chạy cùng đầu vào ở UTC, Asia/Ho_Chi_Minh và America/New_York: kết quả giống nhau.
- Ngày âm không tồn tại, tháng nhuận không tồn tại, ngày dương sai, đầu vào thời gian không có quy ước được chặn.

Đổi đi–về là kiểm tra nhất quán, không phải 64.649 đối chiếu độc lập với lịch nhà nước. 27 mốc tham chiếu và các bất biến tháng giúp kiểm tra thêm, nhưng không biến bộ sao thành bộ đã nghiệm thu.

## Những khác biệt đã xử lý

- 29/01/1968: dữ liệu âm lịch bên trong engine thử nghiệm là 01/01/1968, năm Mậu Thân.
- 21/01/1985: dữ liệu âm lịch bên trong engine thử nghiệm là 01/01/1985, năm Ất Sửu.
- 1985 có tháng 2 nhuận theo quy ước UTC+7, được kiểm tra riêng. Không dùng tháng 10 nhuận của lịch mặc định thư viện để thay thế.

Trong quá trình quét hết dải, còn phát hiện cách ước lượng chỉ số kỳ trăng của lõi lịch cũ có thể tạo ngày âm 0 tại 09/04/2062. Lớp mới chặn kỳ trăng bằng hai phía thay vì giả định ước lượng luôn đúng; ca này đã qua kiểm tra đổi ngược. Chưa thay lõi lịch trên Production trong công việc này.

## Giới hạn còn giữ

- Tý cuối ngày (chỉ số 12, khoảng 23 giờ) **bị chặn rõ ràng**, chờ công việc tiếp theo về ranh giới ngày. Không tự gộp nó với 0 giờ hoặc đẩy sang hôm sau.
- Chế độ tháng nhuận hiện chỉ bật lựa chọn nghiên cứu `same-month`, không tự khẳng định đây là quy tắc của mọi trường phái. Cách chia nửa tháng cần được đối chiếu ở bước quy ước an sao.
- Chưa nghiệm thu vị trí từng sao, miếu/vượng/hãm, Tứ Hóa hay vận hạn bằng một nguồn lá số độc lập.
- Chưa đưa engine, adapter hay dữ liệu thử vào thienmenh.top. Site đang chạy vẫn là v49.13.5.

## Bước kế tiếp

Xử lý giờ Tý đầu/cuối ngày với chính sách được ghi rõ và bộ ca sát 23:00, 00:00, cuối tháng, cuối năm. Sau đó mới nghiệm thu sao theo bộ lá số tham chiếu. Không cần deploy website để thực hiện các bước nghiên cứu này.

## Nguồn và phụ thuộc

- Quy tắc và các mốc kiểm tra lịch: Hồ Ngọc Đức, *Computing the Vietnamese lunar calendar*, bản sao tài liệu tác giả: https://www.xemamlich.uhm.vn/calrules_en.html.
- Nguồn bộ an sao: https://github.com/SylarLong/iztro; tài liệu: https://www.iztro.com/en_US/quick-start.
- Thư viện đang dùng tại `iztro`, phiên bản ghim 2.6.2, giấy phép MIT. Adapter không chứa bản sao thư viện. Khi phân phối engine phải kèm giấy phép và ghi nhận bản quyền của thư viện cùng phụ thuộc liên quan.
- Công thức thiên văn được tách từ lõi lịch đang có trong dự án; bản mới bổ sung kiểm tra đầu vào, bảng tháng, đổi ngược, ràng buộc múi giờ và cách chặn kỳ trăng.
