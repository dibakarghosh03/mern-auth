import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axios from "axios";
import { useState } from "react";
import { useLocation } from "react-router-dom"
import { toast } from "sonner";


const VerifyOtp = () => {
  const { email } = useLocation().state || {};

  const [otp, setOtp] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const onSubmit = async (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/v1/auth/verify-otp`, {
        email, otp
      }, {
        withCredentials: true
      });

      toast.success(data.message);

      window.location.href = "/dashboard";
    } catch (error: Error | any) {
      toast.error(error.response.data.message);
    } finally {
      setLoading(false);
    }
  };

  if(!email) {
    toast.error("Email not found");
    return (
      <div className="h-screen text-red-500 text-center text-2xl font-bold flex items-center justify-center">
        <p>Email not found</p>
      </div>
    )
  }
  else {
    return (
      <div className="h-screen flex justify-center items-center">  
    <Card className="w-full max-w-sm border-none shadow-2xl">
      <CardHeader>
        <CardTitle>Verify Using OTP</CardTitle>
        <CardDescription>
          OTP will be valid for 5 minutes
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">OTP</Label>
              <Input
                id="otp"
                type="text"
                placeholder="123456"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button type="submit" className="w-full" onClick={onSubmit} disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </Button>
      </CardFooter>
    </Card>
    </div>
    )
  }
}

export default VerifyOtp