require('dotenv').config({ quiet: true });

const app = require('./app');

const port = Number(process.env.PORT || 3000);

app.listen(port, (error) => {
    if (error) {
        console.error('Không thể khởi động Finora:', error.message);
        process.exitCode = 1;
        return;
    }
    console.log(`Finora đang chạy tại http://localhost:${port}`);
});
