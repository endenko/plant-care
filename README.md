# 🌱 PlantCare

**Theo dõi cây trồng** — Lịch tưới nước, cảnh báo quá hạn, lịch sử chăm sóc.

## Tính năng

### 📊 Dashboard
- 4 thẻ thống kê: Tổng cây / Quá hạn / Hôm nay / Tưới 7 ngày qua
- ⚠️ Danh sách cây cần tưới (sắp theo mức quá hạn)
- 💡 8 hoạt động gần đây

### 🌿 Cây
- Grid cây với trạng thái tưới hôm nay/quá hạn
- 🔍 Tìm theo tên/loài/chậu/ghi chú
- 🔃 Sắp xếp: hạn gần nhất / tên / quá hạn trước
- 💧 Tưới cây (cập nhật lịch sử chăm sóc)
- 🗑️ Xóa cây (kèm lịch sử)

### ➕ Thêm cây
- Form: tên, loài, khoảng tưới, chậu, ngày tưới cuối, ghi chú

## Cấu trúc
```
plant-care/
├── index.html        # SPA 3 views (Dashboard / Plants / Add)
├── style.css         # Design system (garden green)
├── app.js            # State, render, water logging
├── js/
│   ├── utils.js      # Pure helpers (due calc, overdue, validation)
│   └── data.js       # 6 seed plants
├── tests/            # 16 tests (node:test)
├── package.json
├── LICENSE
├── .gitignore
└── README.md
```

## Chạy test
```bash
npm test
```

**16 tests pass** ✓

## Dữ liệu localStorage
Key `plant-care:state:v1` — JSON: `{ version, plants[], careLog[] }`.

## License
MIT — xem file [LICENSE](./LICENSE).
