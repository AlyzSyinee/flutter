const crypto=require('node:crypto');
function sign(payload){return crypto.createHmac('sha256',process.env.AUTH_SECRET||'').update(payload).digest('hex')}
function parseCookies(header=''){return Object.fromEntries(header.split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),decodeURIComponent(x.slice(i+1))]}))}
function authenticated(req){const token=parseCookies(req.headers.cookie||'').alyz_build_session;if(!token||!process.env.AUTH_SECRET||!process.env.BUILD_USERNAME)return false;const [payload,sig]=token.split('.');if(!payload||!sig)return false;const expected=sign(payload);const a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return false;try{const data=JSON.parse(Buffer.from(payload,'base64url').toString());return data.u===process.env.BUILD_USERNAME&&Number(data.exp)>Date.now()}catch{return false}}
function cookie(value,maxAge){return `alyz_build_session=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`}
module.exports={sign,authenticated,cookie};
