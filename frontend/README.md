# Course Marketplace DApp

## 1. Giới thiệu
Website mua bán khóa học trực tuyến sử dụng blockchain.

## 2. Công nghệ sử dụng
- React + Vite
- Solidity
- Hardhat
- Ganache
- MetaMask
- Express.js
- Pinata/IPFS
- Ethers.js

## 3. Chức năng
- Kết nối ví MetaMask
- Admin thêm khóa học
- Upload ảnh/tài liệu lên IPFS
- Người dùng mua khóa học bằng ETH
- Xem khóa học đã mua
- Xem lịch sử giao dịch
- Admin bật/tắt khóa học

## 4. Cách chạy project
### Backend
cd backend
npm install
npm start

### Blockchain
cd blockchain
npm install
npx hardhat compile
npx hardhat run scripts/deploy.js --network ganache

### Frontend
cd frontend
npm install
npm run dev

## 5. Cấu hình MetaMask
- Network: Ganache
- RPC URL: http://127.0.0.1:7545
- Chain ID: 1337
- Currency: ETH

## 6. Biến môi trường
Xem các file .env.example.