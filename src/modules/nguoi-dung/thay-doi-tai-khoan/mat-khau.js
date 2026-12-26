const crypto = require('node:crypto');

function bamMatKhau(matKhau) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto
        .createHash('sha256')
        .update(`${salt}:${matKhau}`, 'utf8')
        .digest('hex');

    return `sha256$${salt}$${hash}`;
}

function xacMinhMatKhau(matKhau, passwordHash) {
    if (typeof passwordHash !== 'string') return false;

    const [thuatToan, salt, hashCu] = passwordHash.split('$');
    if (thuatToan !== 'sha256' || !salt || !/^[a-f0-9]{64}$/i.test(hashCu || '')) {
        return false;
    }

    const hashMoi = crypto
        .createHash('sha256')
        .update(`${salt}:${matKhau}`, 'utf8')
        .digest();
    const hashLuu = Buffer.from(hashCu, 'hex');

    return hashMoi.length === hashLuu.length &&
        crypto.timingSafeEqual(hashMoi, hashLuu);
}

module.exports = { bamMatKhau, xacMinhMatKhau };
