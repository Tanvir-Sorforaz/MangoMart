import { useContext, useState } from "react";
import "./SignUp_LogIn_Form.css";
import { FaFacebook } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import {Link, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../providers/AuthContext";

const LoginForm = () => {
  const [isActive, setIsActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const { signIn, registerUser, googleSignIn } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/";

  const getReadableAuthError = (error) => {
    const message = error?.message || "Authentication failed";

    if (message.includes("auth/invalid-credential")) {
      return "Invalid email or password.";
    }

    if (message.includes("auth/email-already-in-use")) {
      return "This email is already registered. Please login instead.";
    }

    if (message.includes("auth/weak-password")) {
      return "Password is too weak. Use at least 6 characters.";
    }

    if (message.includes("auth/popup-closed-by-user")) {
      return "Google sign in was closed before completion.";
    }

    return message;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const form = e.target;
    const email = form.email.value;
    const password = form.password.value;

    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (error) {
      setErrorMessage(getReadableAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const form = e.target;
    const name = form.name.value;
    const email = form.email.value;
    const password = form.password.value;
    const phone = form.phone?.value;

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      setIsSubmitting(false);
      return;
    }

    try {
      await registerUser(name, email, password, phone);
      navigate(from, { replace: true });
    } catch (error) {
      setErrorMessage(getReadableAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await googleSignIn();
      navigate(from, { replace: true });
    } catch (error) {
      setErrorMessage(getReadableAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <div className="w-[100%] h-[100%] flex justify-center items-center min-h-screen bg-gradient-to-r from-gray-300 to-blue-200">
      <div className={`container ${isActive ? "active" : ""}`}>
        {/* Login Form */}
        <div className="form-box login">
          <form onSubmit={handleLogin}>
            <h1>Login</h1>
            <div className="input-box">
              <input type="email" name="email" placeholder="Email" required />
              <i className="bx bxs-user"></i>
            </div>
            <div className="input-box">
              <input type="password" name="password" placeholder="Password" required />
              <i className="bx bxs-lock-alt"></i>
            </div>
            <div className="forgot-link">
              <a href="#">Forgot Password?</a>
            </div>
            <button type="submit" className="btnn" disabled={isSubmitting}>{isSubmitting ? "Please wait..." : "Login"}</button>
            <p>or login with social platforms</p>

            <div className="social-icons">
              <Link onClick={handleGoogleSignIn}><FcGoogle /></Link>
              <Link to=""><FaFacebook /></Link>
            </div>

          </form>
        </div>

        {/* Registration Form */}
        <div className="form-box register">
          <form onSubmit={handleRegister}>
            <h1>Registration</h1>
            <div className="input-box">
              <input type="text" name="name" placeholder="Username" required />
              <i className="bx bxs-user"></i>
            </div>
            <div className="input-box">
              <input type="text" name="phone" placeholder="Phone (optional)" />
              <i className="bx bxs-phone"></i>
            </div>
            <div className="input-box">
              <input type="email" name="email" placeholder="Email" required />
              <i className="bx bxs-envelope"></i>
            </div>
            <div className="input-box">
              <input type="password" name="password" placeholder="Password" required />
              <i className="bx bxs-lock-alt"></i>
            </div>
            <button type="submit" className="btnn" disabled={isSubmitting}>{isSubmitting ? "Please wait..." : "Register"}</button>
            <p>or register with social platforms</p>
            
            <div className="social-icons">
              <Link onClick={handleGoogleSignIn}><FcGoogle /></Link>
              <Link to=""><FaFacebook /></Link>
            </div>
            
          </form>
        </div>

        {errorMessage && (
          <div className="text-red-600 text-sm text-center mt-4 px-4">{errorMessage}</div>
        )}

        {/* Toggle Panels */}
        <div className="toggle-box">
          <div className="toggle-panel toggle-left">
            <h1>Hello, Welcome!</h1>
            <p>Don't have an account?</p>
            <button className="btnn register-btnn" type="button" onClick={() => setIsActive(true)}>Register</button>
          </div>

          <div className="toggle-panel toggle-right">
            <h1>Welcome Back!</h1>
            <p>Already have an account?</p>
            <button className="btnn login-btnn" type="button" onClick={() => setIsActive(false)}>Login</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
