import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import { Toaster } from "@/components/ui/sonner";
import VerifyOtp from './pages/VerifyOtp';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import Verify from './pages/Verify';

function App() {

  return (
    <div className='min-h-screen bg-white'>
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<Home/>} />
          <Route path='/login' element={<Login/>} />
          <Route path='/register' element={<Register/>} />
          <Route path='/token/:token' element={<Verify/>} />
          <Route path='/verify-otp' element={<VerifyOtp/>} />
          <Route path='/dashboard' element={<Dashboard/>} />
        </Routes>
      </BrowserRouter>
      <Toaster position='top-right' richColors closeButton theme='light' />
    </div>
  )
}

export default App
