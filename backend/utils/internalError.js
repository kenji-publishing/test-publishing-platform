/**
 * 500番台の応答に入れる文を返す。
 *
 * 例外のメッセージには、SQLの中身・テーブル名・サーバー内のファイルの場所が混ざる。
 * それを利用者（＝攻撃者かもしれない相手）にそのまま返さないよう、
 * 本番では決まった文だけを返し、本当の内容はサーバーの記録（pm2 logs）に残す。
 *
 * 使い方:  res.status(500).json({ error: require('../utils/internalError')(error) })
 * 開発中（NODE_ENV=development）は、これまでどおり本当のメッセージを返す。
 */
module.exports = function internalError(err) {
  console.error('Internal error:', err);
  if (process.env.NODE_ENV === 'development') {
    return (err && err.message) || 'Internal error';
  }
  return 'Internal error';
};
