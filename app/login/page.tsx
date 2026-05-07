import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardBody>
          <form className="flex flex-col gap-3">
            <Input label="Email" type="email" required autoComplete="email" />
            <Input label="Password" type="password" required autoComplete="current-password" />
            <Button type="submit" className="mt-2">
              Sign in
            </Button>
          </form>
        </CardBody>
      </Card>
    </main>
  );
}
