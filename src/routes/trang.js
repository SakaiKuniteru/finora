const express = require('express');
const { hienThiTongQuan } = require('../modules/tong-quan/tong-quan.controller');

const router = express.Router();

router.get('/', hienThiTongQuan);

module.exports = router;
