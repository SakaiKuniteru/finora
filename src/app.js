const express = require('express');
const { engine } = require('express-handlebars');
const path = require('path');
const trang = require('./routes/trang');
const apiFinora = require('./routes/api/finora');
const { traceMiddleware } = require('./middleware/trace');
const { serializeDatetime } = require('./middleware/serialize-datetime');

const app = express();
const thuMucViews = path.join(__dirname, 'views');

app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: 'main',
    layoutsDir: path.join(thuMucViews, 'layouts'),
    partialsDir: path.join(thuMucViews, 'partials')
}));

app.set('view engine', 'hbs');
app.set('views', thuMucViews);
app.use(traceMiddleware);
app.use(serializeDatetime);
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/finora', express.json(), apiFinora);
app.use('/api/finora', (req, res) => res.status(404).json({
    code: 1,
    message: 'API không tồn tại'
}));
app.use('/api/finora', (error, req, res, next) => {
    if (res.headersSent) return next(error);

    const status = error.statusCode || error.status || 500;
    return res.status(status).json({
        code: 1,
        message: status >= 500
            ? 'Đã xảy ra lỗi hệ thống'
            : 'Request không hợp lệ'
    });
});
app.use(trang);

module.exports = app;
