import api from "@/apiInterceptor";
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"

const Home = () => {
  const [isAuth, setIsAuth] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const logout = async () => {
    try {
      await api.post("/v1/auth/logout");
      setIsAuth(false);
      window.location.href = "/";
    } catch (error) {
      console.log(error);
    }
  }

  useEffect(() => {
    async function isAuthenticated() {
      try {
        setLoading(true);
        const response = await api.get("/v1/users/me");
        if (response.status === 200) setIsAuth(true);
      } catch (error) {
        setIsAuth(false);
      } finally {
        setLoading(false);
      }
    }

    isAuthenticated();
  }, []);

  if(loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <p className="text-black text-2xl font-semibold">Loading...</p>
      </div>
    )
  }

  else if(!isAuth) {
    return (
      <div className="h-screen w-screen flex items-center justify-center gap-x-4">
        <Button onClick={() => window.location.href = "/login"}>Login</Button>
        <Button onClick={() => window.location.href = "/register"}>Register</Button>
      </div>
    )
  }

  return (
    <div className="h-screen w-screen flex items-center justify-center gap-x-4">
      <Button onClick={() => window.location.href = "/dashboard"}>
        Profile
      </Button>
      <Button variant={"destructive"} onClick={logout}>Logout</Button>
    </div>
  )
}

export default Home