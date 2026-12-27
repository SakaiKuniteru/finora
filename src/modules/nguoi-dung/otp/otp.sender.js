const nodemailer = require('nodemailer');
const zaloTokenService = require('./zalo-token.service');

async function guiEmail({ den, maOtp }) {
    if (
        !process.env.SMTP_USER ||
        !process.env.SMTP_APP_PASSWORD
    ) {
        throw new Error('Chưa cấu hình SMTP gửi email');
    }

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_APP_PASSWORD
        }
    });

    await transporter.sendMail({
        // from: `"Finora" <${process.env.MAIL_FROM || process.env.SMTP_USER}>`,\
        from: `"FINORA" <${process.env.SMTP_USER}>`,
        to: den,
        subject: '🔐 Mã xác thực tài khoản Finora',

        text: `
    Xin chào ${hoTen}!

    Finora đã nhận được yêu cầu xác thực tài khoản của bạn.

    Mã OTP của bạn: ${maOtp}

    Mã xác thực có hiệu lực trong 10 phút kể từ thời điểm gửi.

    LƯU Ý BẢO MẬT:
    - Không chia sẻ mã OTP với bất kỳ ai.
    - Finora không bao giờ yêu cầu bạn cung cấp mã OTP qua điện thoại hoặc tin nhắn.
    - Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.

    Cảm ơn bạn đã tin tưởng và sử dụng Finora!

    Finora - Quản lý tài chính thông minh.
        `.trim(),

        html: `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Mã xác thực Finora</title>
    </head>

    <body style="
        margin: 0;
        padding: 0;
        background-color: #F3F6FA;
        font-family: Arial, Helvetica, sans-serif;
        color: #192B45;
    ">

        <div style="
            display: none;
            max-height: 0;
            overflow: hidden;
            opacity: 0;
        ">
            Mã xác thực tài khoản Finora của bạn. Mã có hiệu lực trong 10 phút.
        </div>

        <table width="100%" cellpadding="0" cellspacing="0"
            style="background-color: #F3F6FA; padding: 40px 12px;">
            <tr>
                <td align="center">

                    <table width="100%" cellpadding="0" cellspacing="0"
                        style="
                            max-width: 560px;
                            background-color: #FFFFFF;
                            border-radius: 16px;
                            overflow: hidden;
                            box-shadow: 0 4px 20px rgba(23, 59, 131, 0.07);
                        ">

                        <!-- HEADER -->
                        <tr>
                            <td align="center" style="
                                padding: 32px 24px;
                                background-color: #173B83;
                                background-image: linear-gradient(
                                    135deg, #173B83, #141ED2
                                );
                            ">
                                <div style="
                                    font-size: 32px;
                                    font-weight: 800;
                                    letter-spacing: 1px;
                                    color: #FFFFFF;
                                ">
                                    Finora<span style="color: #FDB71A;">.</span>
                                </div>

                                <div style="
                                    margin-top: 8px;
                                    font-size: 13px;
                                    color: #DCE7FF;
                                    letter-spacing: 0.5px;
                                ">
                                    QUẢN LÝ TÀI CHÍNH THÔNG MINH
                                </div>
                            </td>
                        </tr>

                        <!-- CONTENT -->
                        <tr>
                            <td style="padding: 36px 32px 24px;">

                                <div style="
                                    font-size: 23px;
                                    font-weight: 700;
                                    color: #173B83;
                                    text-align: center;
                                    margin-bottom: 16px;
                                ">
                                    Xác thực tài khoản của bạn
                                </div>

                                <div style="
                                    font-size: 15px;
                                    line-height: 1.8;
                                    color: #526176;
                                    text-align: center;
                                ">
                                    Xin chào!
                                    <br>
                                    Chúng tôi đã nhận được yêu cầu xác thực
                                    tài khoản Finora của bạn.
                                    <br>
                                    Vui lòng sử dụng mã xác thực bên dưới
                                    để tiếp tục.
                                </div>

                                <!-- OTP BOX -->
                                <div style="
                                    margin: 30px 0;
                                    padding: 24px 16px;
                                    background-color: #F3F6FA;
                                    border: 1px dashed #A9BCDF;
                                    border-radius: 12px;
                                    text-align: center;
                                ">
                                    <div style="
                                        font-size: 12px;
                                        font-weight: 700;
                                        color: #64748B;
                                        letter-spacing: 2px;
                                        margin-bottom: 14px;
                                    ">
                                        MÃ XÁC THỰC OTP
                                    </div>

                                    <div style="
                                        font-size: 36px;
                                        font-weight: 800;
                                        letter-spacing: 10px;
                                        color: #173B83;
                                    ">
                                        ${maOtp}
                                    </div>

                                    <div style="
                                        margin-top: 16px;
                                        font-size: 13px;
                                        color: #64748B;
                                    ">
                                        Mã có hiệu lực trong
                                        <strong style="color: #EC1C24;">
                                            10 phút
                                        </strong>
                                        kể từ thời điểm gửi.
                                    </div>
                                </div>

                                <!-- SECURITY WARNING -->
                                <div style="
                                    padding: 18px;
                                    background-color: #FFF8E8;
                                    border-radius: 10px;
                                    border-left: 4px solid #FDB71A;
                                ">
                                    <div style="
                                        font-size: 14px;
                                        font-weight: 700;
                                        color: #8A5A00;
                                        margin-bottom: 8px;
                                    ">
                                        🔒 Lưu ý bảo mật
                                    </div>

                                    <div style="
                                        font-size: 13px;
                                        line-height: 1.8;
                                        color: #765B2B;
                                    ">
                                        • Không chia sẻ mã OTP với bất kỳ ai.
                                        <br>
                                        • Finora không bao giờ yêu cầu bạn
                                        cung cấp mã OTP qua điện thoại.
                                        <br>
                                        • Nếu bạn không thực hiện yêu cầu này,
                                        vui lòng bỏ qua email.
                                    </div>
                                </div>

                                <div style="
                                    margin-top: 28px;
                                    font-size: 14px;
                                    line-height: 1.8;
                                    color: #526176;
                                ">
                                    Cảm ơn bạn đã tin tưởng và lựa chọn
                                    <strong style="color: #173B83;">
                                        Finora
                                    </strong>.
                                    <br>
                                    Chúc bạn có những trải nghiệm quản lý
                                    tài chính hiệu quả!
                                </div>

                            </td>
                        </tr>

                        <!-- FOOTER -->
                        <tr>
                            <td align="center" style="
                                padding: 24px;
                                background-color: #F8FAFD;
                                border-top: 1px solid #E8EDF5;
                            ">
                                <div style="
                                    font-size: 13px;
                                    font-weight: 700;
                                    color: #173B83;
                                ">
                                    Finora – Your Finance, Your Future.
                                </div>

                                <div style="
                                    margin-top: 10px;
                                    font-size: 12px;
                                    line-height: 1.7;
                                    color: #94A3B8;
                                ">
                                    Đây là email được gửi tự động.
                                    <br>
                                    Vui lòng không trả lời email này.
                                    <br>
                                    © ${new Date().getFullYear()} Finora.
                                    All rights reserved.
                                </div>
                            </td>
                        </tr>

                    </table>

                </td>
            </tr>
        </table>

    </body>
    </html>
        `
    });
}

async function guiZalo({ den, maOtp, nguoiDungId }) {
    const accessToken = await zaloTokenService.layAccessToken();
    const templateId = process.env.ZBS_OTP_TEMPLATE_ID;

    if (!accessToken || !templateId) {
        throw new Error('Chưa cấu hình Zalo ZBS');
    }

    // Số chuẩn +84... chuyển thành 84... cho ZBS.
    const soDienThoai = den.replace(/\D/g, '');

    const response = await fetch(
        'https://business.openapi.zalo.me/message/template',
        {
            method: 'POST',
            headers: {
                access_token: accessToken,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phone: soDienThoai,
                template_id: templateId,
                template_data: { otp: maOtp },
                tracking_id: `finora${nguoiDungId}${Date.now()}`
            })
        }
    );

    const ketQua = await response.json();

    if (!response.ok || ketQua.error !== 0) {
        throw new Error('Zalo không gửi được OTP');
    }
}

async function guiSms({ den, maOtp }) {
    // Chưa có SMS gateway nên không giả lập gửi thành công.
    // Thêm code gọi API provider tại đây sau khi bạn chọn gateway.
    void den;
    void maOtp;

    const loi = new Error('Chưa cấu hình SMS gateway');
    loi.statusCode = 503;
    throw loi;
}

async function guiOtp({ kenh, den, maOtp, nguoiDungId }) {
    if (kenh === 'email') {
        return guiEmail({ den, maOtp });
    }

    if (kenh === 'sms') {
        return guiSms({ den, maOtp });
    }

    if (kenh === 'zalo') {
        return guiZalo({ den, maOtp, nguoiDungId });
    }

    throw new Error('Kênh OTP không hợp lệ');
}

module.exports = { guiOtp };