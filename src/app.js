const express = require('express');
const { engine } = require('express-handlebars');
const path = require('path');
const trang = require('./routes/trang');
const apiFinora = require('./routes/api/finora');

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
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/finora', express.json(), apiFinora);
app.use(trang);

module.exports = app;
