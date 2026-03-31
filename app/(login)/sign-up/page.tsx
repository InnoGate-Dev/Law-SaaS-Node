import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Login } from "../login";

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="animate-spin h-8 w-8 text-amber-500" /></div>}>
      <Login mode="signup" />
    </Suspense>
  );
}
