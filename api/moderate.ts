const BLOCKED_KEYWORDS = [
  'cá độ',
  'tài xỉu',
  'vay nóng',
  'tín dụng đen',
  'bán dâm',
  'ma túy',
  'lừa đảo',
  'cờ bạc',
  'casino',
  'bet88',
];

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      text?: string;
      isVerifiedUser?: boolean;
      fuelShareVnd?: number | null;
      maxFuelShareVnd?: number;
    };

    const text = String(body.text || '').toLowerCase();
    const maxFuel = Number(body.maxFuelShareVnd || 50000);

    for (const kw of BLOCKED_KEYWORDS) {
      if (text.includes(kw)) {
        return new Response(
          JSON.stringify({
            allowed: false,
            status: 'hidden',
            reason: `Phát hiện từ khóa vi phạm ("${kw}") bởi bộ lọc Vercel Serverless.`,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          }
        );
      }
    }

    if (
      typeof body.fuelShareVnd === 'number' &&
      body.fuelShareVnd > maxFuel
    ) {
      return new Response(
        JSON.stringify({
          allowed: true,
          status: 'flagged',
          reason: `Mức chia xăng vượt ngưỡng ${maxFuel.toLocaleString('vi-VN')}đ, chuyển hậu kiểm.`,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        allowed: true,
        status: body.isVerifiedUser ? 'auto_approved' : 'flagged',
        reason: body.isVerifiedUser
          ? 'Phê duyệt tự động qua Vercel Serverless.'
          : 'Chờ hậu kiểm.',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  } catch {
    return new Response(
      JSON.stringify({ allowed: false, error: 'Payload kiểm duyệt không hợp lệ.' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
}
