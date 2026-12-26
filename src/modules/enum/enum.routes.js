const express = require('express');
const { enums } = require('./enum.data');

const router = express.Router();

function escapeXml(giaTri) {
    const kyTuCanEscape = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;'
    };

    return String(giaTri).replace(/[&<>"']/g, (kyTu) => kyTuCanEscape[kyTu]);
}

function taoXmlCacGiaTri(danhSach) {
    return danhSach.map(({ name, value }) => `
        <data>
            <name>${escapeXml(name)}</name>
            <value>${escapeXml(value)}</value>
        </data>
    `).join('');
}

function guiXml(res, statusCode, noiDung) {
    const trace = escapeXml(res.locals.trace || '');
    const noiDungCoTrace = noiDung.replace(
        '</ResponseMsg>',
        `<trace>${trace}</trace>\n</ResponseMsg>`
    );
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${noiDungCoTrace}`;

    return res
        .status(statusCode)
        .set('Content-Type', 'application/xml; charset=utf-8')
        .set('X-Content-Type-Options', 'nosniff')
        .send(xml);
}

router.get('/', (req, res) => {
    const { name } = req.query;

    // Có name thì chỉ trả đúng enum đó
    if (name !== undefined) {
        if (typeof name !== 'string' || !Object.hasOwn(enums, name)) {
            return guiXml(
                res,
                400,
                `<ResponseMsg>
                    <code>1</code>
                    <data />
                    <message>Enum name không hợp lệ</message>
                </ResponseMsg>`
            );
        }

        return guiXml(
            res,
            200,
            `<ResponseMsg>
                <code>0</code>
                ${taoXmlCacGiaTri(enums[name])}
                <message />
            </ResponseMsg>`
        );
    }

    // Không có name thì trả toàn bộ enum
    const cacEnumXml = Object.entries(enums)
        .map(([tenEnum, danhSach]) => `
            <${tenEnum}>
                ${taoXmlCacGiaTri(danhSach)}
            </${tenEnum}>
        `)
        .join('');

    return guiXml(
        res,
        200,
        `<ResponseMsg>
            <code>0</code>
            ${cacEnumXml}
            <message />
        </ResponseMsg>`
    );
});

module.exports = router;