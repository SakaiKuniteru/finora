const crypto = require('node:crypto');

const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
});

function taoTrace() {
    const cacPhan = Object.fromEntries(
        formatter.formatToParts(new Date())
            .map(({ type, value }) => [type, value])
    );
    const datetime = `${cacPhan.year}-${cacPhan.month}-${cacPhan.day} ` +
        `${cacPhan.hour}:${cacPhan.minute}:${cacPhan.second}`;
    const appName = process.env.APP_NAME || 'FINORA';
    const port = process.env.PORT || '3000';
    const traceId = crypto.randomBytes(16).toString('hex');

    return `${appName}:${port}-${traceId}-${datetime}`;
}

function chuanHoaResponse(duLieu, trace, statusCode) {
    const laObjectThuong =
        duLieu !== null &&
        typeof duLieu === 'object' &&
        !Array.isArray(duLieu) &&
        (Object.getPrototypeOf(duLieu) === Object.prototype ||
            Object.getPrototypeOf(duLieu) === null);

    const body = laObjectThuong ? duLieu : {};
    const coData = Object.hasOwn(body, 'data');
    const duLieuThem = Object.fromEntries(
        Object.entries(body).filter(([key]) =>
            !['code', 'data', 'message', 'trace'].includes(key)
        )
    );

    let data = coData
        ? body.data
        : (laObjectThuong ? duLieuThem : (duLieu ?? {}));
    if (coData && Object.keys(duLieuThem).length > 0) {
        if (
            data !== null &&
            typeof data === 'object' &&
            !Array.isArray(data)
        ) {
            data = { ...data, ...duLieuThem };
        } else {
            data = { ketQua: data, ...duLieuThem };
        }
    }

    return {
        code: Object.hasOwn(body, 'code')
            ? body.code
            : (statusCode >= 400 ? 1 : 0),
        data,
        message: body.message ?? '',
        trace
    };
}

function traceMiddleware(req, res, next) {
    const trace = taoTrace();
    res.locals.trace = trace;

    const jsonGoc = res.json.bind(res);
    res.json = (duLieu) => jsonGoc(
        chuanHoaResponse(duLieu, trace, res.statusCode)
    );

    next();
}

module.exports = { taoTrace, traceMiddleware };
