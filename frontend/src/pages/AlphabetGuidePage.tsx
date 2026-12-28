import { ArrowLeft, ArrowRight, Compass, Headphones, PenTool, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AlphabetGuidePage() {
  return (
    <main className="min-h-dvh bg-hanji px-4 py-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <header className="space-y-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trang chủ
          </Link>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-washi px-3 py-1 text-xs font-medium text-ink-muted">
            <Compass className="h-3.5 w-3.5 text-ink" />
            Cẩm nang cho người mới bắt đầu
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Bắt đầu học bảng chữ cái từ đâu?
          </h1>
          <p className="text-sm leading-relaxed text-ink-muted">
            Nếu bạn chưa từng học chữ Nhật hay chữ Hàn, hãy đi theo lộ trình 4 bước ngắn bên dưới
            trước khi tạo bộ từ vựng. Mỗi ngày chỉ cần 10–15 phút là thuộc nhanh.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="flex flex-col gap-4 rounded-3xl border border-vermilion/25 bg-white/90 p-5 shadow-xs">
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-vermilion-soft px-3 py-0.5 font-jp text-xs font-bold text-vermilion">
                あ・ア · Tiếng Nhật
              </span>
              <h2 className="text-lg font-bold text-ink">Hiragana &amp; Katakana</h2>
              <p className="text-xs text-ink-muted">Tổng 104 ký tự mỗi bảng (ưu tiên học 46 âm cơ bản trước).</p>
            </div>

            <ol className="space-y-2 text-xs leading-relaxed text-ink-muted">
              <li>
                <strong className="text-ink">1. Hiragana cơ bản (46 chữ):</strong> học từng hàng{' '}
                <span className="font-jp">あ → か → さ → た...</span>
              </li>
              <li>
                <strong className="text-ink">2. Âm đục &amp; âm ghép:</strong> nắm quy tắc{' '}
                <span className="font-jp">゛ ゜</span> và <span className="font-jp">きゃ・しゃ</span>.
              </li>
              <li>
                <strong className="text-ink">3. Katakana (từ mượn):</strong> dùng trò{' '}
                <em>Ghép Hiragana ↔ Katakana</em> để nhớ nhanh gấp đôi.
              </li>
              <li>
                <strong className="text-ink">4. Xem thứ tự nét SVG:</strong> chạm từng chữ để xem
                hoạt hình nét viết KanjiVG và nghe phát âm.
              </li>
            </ol>

            <Link
              to="/kana"
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-vermilion px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Vào bảng chữ Nhật
              <ArrowRight className="h-4 w-4" />
            </Link>
          </article>

          <article className="flex flex-col gap-4 rounded-3xl border border-jade/25 bg-white/90 p-5 shadow-xs">
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-jade-soft px-3 py-0.5 font-kr text-xs font-bold text-jade">
                한・글 · Tiếng Hàn
              </span>
              <h2 className="text-lg font-bold text-ink">Hangul (40 jamo)</h2>
              <p className="text-xs text-ink-muted">Cấu trúc khoa học, rất nhanh đọc được chữ chỉ sau vài buổi.</p>
            </div>

            <ol className="space-y-2 text-xs leading-relaxed text-ink-muted">
              <li>
                <strong className="text-ink">1. 10 nguyên âm cơ bản:</strong>{' '}
                <span className="font-kr">ㅏ ㅑ ㅓ ㅕ ㅗ ㅛ ㅜ ㅠ ㅡ ㅣ</span>.
              </li>
              <li>
                <strong className="text-ink">2. 14 phụ âm cơ bản:</strong> lưu ý{' '}
                <span className="font-kr">ㅇ</span> đầu âm tiết là âm câm.
              </li>
              <li>
                <strong className="text-ink">3. Thực hành ghép âm:</strong> dùng công cụ ghép{' '}
                <span className="font-kr">ㅎ + ㅏ + ㄴ = 한</span> và bấm nghe.
              </li>
              <li>
                <strong className="text-ink">4. Phụ âm căng, nguyên âm ghép &amp; Batchim:</strong>{' '}
                nắm 7 nhóm âm cuối là đọc được hầu hết từ vựng.
              </li>
            </ol>

            <Link
              to="/hangul"
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-jade px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Vào bảng chữ Hàn
              <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        </section>

        <section className="grid grid-cols-1 gap-2.5 rounded-2xl border border-paper-line bg-white/80 p-4 text-xs text-ink-muted sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <p>
              <strong className="text-ink">Nghe kèm nhìn:</strong> chạm chữ là phát âm ngay, dễ quen
              tai hơn học vẹt mặt chữ.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <PenTool className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <p>
              <strong className="text-ink">Viết theo nét:</strong> ưu tiên nét từ trái sang phải,
              từ trên xuống dưới.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <p>
              <strong className="text-ink">Ghép với từ vựng:</strong> thuộc cơ bản rồi thì vào{' '}
              <Link to="/collections" className="font-semibold text-ink underline">
                Bộ từ
              </Link>{' '}
              tạo ngay bài học đầu tiên.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
