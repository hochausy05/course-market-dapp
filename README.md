# Course Marketplace DApp

## 1. Giới thiệu

Course Marketplace DApp là website mua bán khóa học trực tuyến sử dụng blockchain.

Người dùng có thể kết nối ví MetaMask, xem danh sách khóa học và mua khóa học bằng ETH trên mạng Ganache. Admin có thể thêm khóa học mới, upload ảnh và tài liệu khóa học lên Pinata/IPFS.

## 2. Công nghệ sử dụng

- React + Vite
- Solidity
- Hardhat
- Ganache
- MetaMask
- Ethers.js
- Express.js
- Pinata/IPFS

## 3. Chức năng chính

### Người dùng

- Kết nối ví MetaMask
- Xem danh sách khóa học
- Tìm kiếm khóa học
- Mua khóa học bằng ETH
- Xem các khóa học đã mua
- Xem tài liệu khóa học sau khi mua
- Xem lịch sử mua khóa học
- Xem lịch sử ETH đã trả

### Admin

- Thêm khóa học mới
- Upload ảnh khóa học lên IPFS
- Upload tài liệu khóa học lên IPFS
- Lưu thông tin khóa học vào smart contract
- Ẩn/hiện khóa học
- Xem thống kê tổng khóa học, khóa đang mở bán, giao dịch và doanh thu
- Xem lịch sử ETH đã nhận

## 4. Vai trò của blockchain

Blockchain được sử dụng để:

- Lưu thông tin khóa học
- Lưu giá khóa học bằng ETH
- Xử lý giao dịch mua khóa học
- Ghi nhận quyền sở hữu khóa học của từng ví
- Lưu lịch sử mua khóa học
- Phát event giao dịch để frontend hiển thị lịch sử ETH
- Đảm bảo dữ liệu giao dịch minh bạch và khó bị thay đổi

## 5. Vai trò của IPFS/Pinata

File ảnh và tài liệu khóa học không được lưu trực tiếp trên blockchain vì sẽ tốn gas.

Thay vào đó, file được upload lên Pinata/IPFS và blockchain chỉ lưu CID của file.

Luồng xử lý:

```text
File khóa học -> Backend Express -> Pinata/IPFS -> CID -> Smart Contract