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

function dinhDangDatetime(giaTri) {
    if (!(giaTri instanceof Date) || Number.isNaN(giaTri.getTime())) {
        return null;
    }

    const cacPhan = Object.fromEntries(
        formatter.formatToParts(giaTri).map(({ type, value }) => [type, value])
    );
    return `${cacPhan.year}-${cacPhan.month}-${cacPhan.day}` +
        `T${cacPhan.hour}:${cacPhan.minute}:${cacPhan.second}+07:00`;
}

function dinhDangDatetimeTrongDuLieu(giaTri) {
    if (giaTri instanceof Date) {
        return dinhDangDatetime(giaTri);
    }

    if (Array.isArray(giaTri)) {
        return giaTri.map(dinhDangDatetimeTrongDuLieu);
    }

    if (giaTri === null || typeof giaTri !== 'object') {
        return giaTri;
    }

    const prototype = Object.getPrototypeOf(giaTri);
    if (prototype !== Object.prototype && prototype !== null) {
        return giaTri;
    }

    return Object.fromEntries(
        Object.entries(giaTri).map(([khoa, giaTriCon]) => [
            khoa,
            dinhDangDatetimeTrongDuLieu(giaTriCon)
        ])
    );
}

function serializeDatetime(req, res, next) {
    const jsonGoc = res.json.bind(res);

    res.json = (duLieu) => jsonGoc(dinhDangDatetimeTrongDuLieu(duLieu));
    next();
}

module.exports = {
    dinhDangDatetime,
    dinhDangDatetimeTrongDuLieu,
    serializeDatetime
};
