
export default function LoginPage() {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-white">BuildMind</h1>
            <p className="mt-2 text-sm text-muted">
              登录你的构筑工作台
            </p>
          </div>
  
          <form className="space-y-4">
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                邮箱
              </label>
              <input
                type="email"
                placeholder="请输入邮箱"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>
  
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                密码
              </label>
              <input
                type="password"
                placeholder="请输入密码"
                className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>
  
            <button
              type="button"
              className="h-11 w-full rounded-lg bg-primary font-medium text-white transition hover:brightness-110"
            >
              登录
            </button>
          </form>
        </div>
      </main>
    );
  }
  