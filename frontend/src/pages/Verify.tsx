import axios from "axios";
import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

const Verify = () => {
    const { token } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function verifyUser(token: string) {
            try {
                const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/v1/auth/verify/${token}`);

                toast.success(data.message);
                navigate("/login");
            } catch (error: Error | any) {
                toast.error(error.response.data.message);
                navigate("/register");
            } finally {
                setLoading(false);
            }
        }
        if (token) {
            setLoading(true);
            verifyUser(token);
        }
    }, []);
    
    if(!token) {
        return (
            <div className="h-screen w-screen flex justify-center items-center">
                <p className="text-2xl font-semibold text-red-400">Token not found</p>
            </div>
        )
    }
    else if(loading) {
        return (
            <div className="h-screen w-screen flex justify-center items-center">
                <p className="text-2xl font-semibold text-emerald-400">Verifying...</p>
            </div>
        )
    }
  return (
    <div>Verify</div>
  )
}

export default Verify