const express = require('express');
const enumRoutes = require('../../modules/enum/enum.routes');
const nguoiDungRoutes = require('../../modules/nguoi-dung/nguoi-dung.routes');

const router = express.Router();

router.get('/', (req, res) => {
    res.json({
        ungDung: 'Finora',
        trangThai: 'hoat_dong',
        api: '/api/finora'
    });
});

router.use('/enums', enumRoutes);
router.use('/nguoi-dung', nguoiDungRoutes);

module.exports = router;
