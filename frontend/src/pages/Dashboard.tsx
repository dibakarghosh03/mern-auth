import api from "@/apiInterceptor";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface UserType {
  _id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

const Dashboard = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const navigate = useNavigate();

  const logout = async () => {
    try {
        await api.post("/v1/auth/logout");
        toast.success("Logout successful");

        navigate("/login");
    } catch (error: Error | any) {
        toast.error(error.response.data.message);
    }
  }

  useEffect(() => {
    async function checkAuth() {
      setLoading(true);
      try {
        const response = await api.get(`/v1/users/me`);
        setUser(response.data.user); // Assuming your response shape is { success: true, user: {...} }
      } catch (error: Error | any) {
        console.log("User not found");
        toast.error(error?.response?.data?.message || "An error occurred.");
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, []);

  if (loading) return <div className="text-black">Loading...</div>;

  if (!loading && !user)
    return (
      <div className="text-black space-y-4">
        <p>User not found</p>
        <Button onClick={() => (window.location.href = "/login")}>
          Login
        </Button>
      </div>
    );

  return (
    <div className="h-screen w-screen flex justify-center items-center">
      <Card className="w-[400px] border-none shadow-2xl">
        <CardHeader>
          <CardTitle className="text-xl">Welcome, {user?.name} 👋</CardTitle>
          <CardDescription>Here's your account information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <div>
            <span className="font-medium text-black">Email:</span> {user?.email}
          </div>
          <div>
            <span className="font-medium text-black">Role:</span> {user?.role}
          </div>
          <div>
            <span className="font-medium text-black">Joined:</span>{" "}
            {new Date(user?.createdAt || "").toLocaleString()}
          </div>
          <div>
            <span className="font-medium text-black">Last Updated:</span>{" "}
            {new Date(user?.updatedAt || "").toLocaleString()}
          </div>
          <div>
            <span className="font-medium text-black">User ID:</span> {user?._id}
          </div>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button variant={"destructive"} onClick={logout}>
            Logout
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Dashboard;
