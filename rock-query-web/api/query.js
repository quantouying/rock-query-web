const TARGET_URL = 'https://x8m8.ams.game.qq.com/ide/';

function cleanCookie(cookie = '') {
  return String(cookie)
    .replace(/[\r\n]+/g, '; ')
    .replace(/;{2,}/g, ';')
    .trim();
}

function nowBeijing() {
  return new Date().toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour12: false
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function classify(ret, rawMsg = '') {
  const msg = String(rawMsg || '');

  // 这里完全按你易语言原逻辑：ret = 100001 判断为出库时正常
  if (Number(ret) === 100001) {
    return {
      type: 'normal',
      status: '正常',
      message: '该兑换码出库时正常'
    };
  }

  if (msg.includes('已被使用') || msg.includes('已经使用')) {
    return { type: 'used', status: '已使用', message: '已被使用' };
  }

  if (msg.includes('不存在') || msg.includes('无效')) {
    return { type: 'invalid', status: '无效码', message: '无效码' };
  }

  if (msg.includes('已过期') || msg.includes('过期')) {
    return { type: 'expired', status: '已过期', message: '已过期' };
  }

  if (msg.includes('登录') || msg.toLowerCase().includes('cookie')) {
    return { type: 'cookie', status: 'Cookie失效', message: 'Cookie可能失效' };
  }

  if (msg) {
    return { type: 'unknown', status: '其他返回', message: msg };
  }

  return { type: 'unknown', status: '未知返回', message: `未知返回 ret=${ret ?? ''}` };
}

async function queryOne(cdk, cookie) {
  const body = new URLSearchParams({
    iChartId: '360564',
    iSubChartId: '360564',
    sIdeToken: 'FDwsDR',
    e_code: '0',
    g_code: '0',
    eas_url: 'http%3A%2F%2Frocom.qq.com%2Fact%2Fa20241224cdk%2F',
    sArea: '137',
    sPlatId: '1',
    realArea: '2',
    realPlatId: '2',
    sPassword: cdk
  });

  const resp = await fetch(TARGET_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Referer': 'https://rocom.qq.com/',
      'Origin': 'https://rocom.qq.com',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Cookie': cookie
    },
    body: body.toString()
  });

  const text = await resp.text();
  if (!text.trim()) {
    return {
      cdk,
      type: 'error',
      status: '接口无返回',
      message: '接口无返回',
      ret: '',
      rawMsg: '',
      rawText: '',
      time: nowBeijing()
    };
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch (err) {
    return {
      cdk,
      type: 'error',
      status: '解析失败',
      message: 'JSON解析失败',
      ret: '',
      rawMsg: '',
      rawText: text.slice(0, 1000),
      time: nowBeijing()
    };
  }

  const ret = json.ret;
  const rawMsg = json.sMsg || '';
  const result = classify(ret, rawMsg);

  return {
    cdk,
    ...result,
    ret,
    rawMsg,
    rawText: text.slice(0, 1000),
    time: nowBeijing()
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  try {
    const { cookie, cdks } = req.body || {};
    const cleanedCookie = cleanCookie(cookie);

    if (!cleanedCookie) {
      return res.status(400).json({ error: 'Cookie不能为空' });
    }

    const list = Array.isArray(cdks)
      ? cdks.map(x => String(x).trim()).filter(Boolean)
      : [];

    if (!list.length) {
      return res.status(400).json({ error: '兑换码不能为空' });
    }

    if (list.length > 50) {
      return res.status(400).json({ error: '一次最多查询50个，太多容易触发风控' });
    }

    const results = [];

    // 逐个查，降低接口风控概率。
    // 如果有人直接一次传多个 CDK 到后端，这里也会每个间隔 3 秒。
    for (let i = 0; i < list.length; i++) {
      const cdk = list[i];
      try {
        const item = await queryOne(cdk, cleanedCookie);
        results.push(item);
      } catch (err) {
        results.push({
          cdk,
          type: 'error',
          status: '请求失败',
          message: err.message || '请求失败',
          ret: '',
          rawMsg: '',
          rawText: '',
          time: nowBeijing()
        });
      }

      if (i < list.length - 1) {
        await sleep(3000);
      }
    }

    return res.status(200).json({ results });
  } catch (err) {
    return res.status(500).json({ error: err.message || '服务器错误' });
  }
}
