/**
 * よく出るエラー文に「目印（code）」を付ける表。
 *
 * サーバーのエラー文は英語で書かれていて約370か所ある。全部を各言語にするのは現実的でないので、
 * 利用者がよく目にするもの（ログイン・登録・公開・購入・AIツール）だけ、ここで目印を付ける。
 * 画面側は js/navbar.js の API_ERROR_TEXT がその目印を見て、利用者の言語の文に差し替える。
 *
 * 仕組み: attachErrorCodes() が res.json を包み、400番台・500番台の応答の error が
 *         下の表にあって、まだ code が付いていなければ code を足す。
 *         すでに code が付いている応答には触らない（各ルートが付けた目印が優先）。
 *
 * 足し方: ①ここに「英語の文: '目印'」を1行足す ②navbar.js の API_ERROR_TEXT に同じ目印で10言語の文を足す。
 *         片方だけだと英語のまま出る（壊れはしない）。
 */

const CODE_BY_MESSAGE = {
    // ログイン・登録・ログイン状態
    'Authentication required': 'AUTH_REQUIRED',
    'Token expired': 'SESSION_EXPIRED',
    'Invalid token': 'SESSION_EXPIRED',
    'Account inactive': 'ACCOUNT_INACTIVE',
    'Forbidden': 'FORBIDDEN',
    'Invalid credentials': 'INVALID_CREDENTIALS',
    'User already exists': 'EMAIL_TAKEN',
    'Invalid or expired link': 'INVALID_LINK',
    'Invalid or expired token': 'INVALID_LINK',
    'User not found': 'USER_NOT_FOUND',

    // サーバー側の失敗（本番では中身を返さないので、どれも同じ案内でよい）
    'Internal error': 'SERVER_ERROR',
    'Internal Server Error': 'SERVER_ERROR',
    'Authentication error': 'SERVER_ERROR',
    'Login failed': 'SERVER_ERROR',
    'Registration failed': 'SERVER_ERROR',
    'Google Sign-In failed': 'SERVER_ERROR',
    'Failed to get profile': 'SERVER_ERROR',
    'Failed to update profile': 'SERVER_ERROR',
    'Failed to reset password': 'SERVER_ERROR',
    'Failed to change password': 'SERVER_ERROR',

    // 作品（公開・編集・削除・読む）
    'Work not found': 'WORK_NOT_FOUND',
    'Work not found or unauthorized': 'WORK_NOT_FOUND',
    'Not your work': 'NOT_YOUR_WORK',
    'Not authorized to edit this work': 'NOT_YOUR_WORK',
    'Not authorized to delete this work': 'NOT_YOUR_WORK',
    'Purchase required': 'PURCHASE_REQUIRED',
    'Purchase required to access full content': 'PURCHASE_REQUIRED',
    'No file uploaded': 'NO_FILE',
    'No file': 'NO_FILE',
    'Image file is required (jpeg/png/webp)': 'BAD_TYPE',

    // AIツールの注文
    'Order not found': 'ORDER_NOT_FOUND',
    'Text is required': 'TEXT_REQUIRED',
    'Daily comparison limit reached. Please try again tomorrow.': 'SAMPLE_LIMIT'
};

function attachErrorCodes(req, res, next) {
    const json = res.json.bind(res);
    res.json = function (body) {
        try {
            if (res.statusCode >= 400 && body && typeof body === 'object' && !Array.isArray(body)
                && typeof body.error === 'string' && !body.code) {
                const code = Object.prototype.hasOwnProperty.call(CODE_BY_MESSAGE, body.error)
                    ? CODE_BY_MESSAGE[body.error] : null;
                if (code) body = Object.assign({}, body, { code });
            }
        } catch (e) { /* 目印が付かないだけ。応答はそのまま返す */ }
        return json(body);
    };
    next();
}

module.exports = { CODE_BY_MESSAGE, attachErrorCodes };
