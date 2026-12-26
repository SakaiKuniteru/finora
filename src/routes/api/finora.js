const express = require('express');
const enumRoutes = require('../../modules/enum/enum.routes');
const nguoiDungRoutes = require('../../modules/nguoi-dung/nguoi-dung.routes');

const router = express.Router();

router.get('/', (req, res) => {
    res.json({
        ungDung: 'Finora',
        trangThai: '20',
        tenTrangThai: 'Hoạt động',
        api: '/api/finora'
    });
});

router.use('/enums', enumRoutes);
router.use('/', nguoiDungRoutes);

module.exports = router;
