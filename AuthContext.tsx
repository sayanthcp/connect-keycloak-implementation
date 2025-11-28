import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import keycloak from "./keycloak";
import secureLocalStorage from "react-secure-storage";
import { jwtDecode } from "jwt-decode";
import RegistrationServices from "@/services/RegistrationServices";
import {
  setAccessToken,
  setKeycloakId,
  setTenantId,
  setUserId,
  setUserName,
  setUserStatus,
  setUserType,
} from "@/redux/store/authSlice";
import type { AppDispatch } from "@/redux/store";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

// ------------------------------------
// TYPES
// ------------------------------------
interface AuthContextType {
  keycloak: Keycloak.KeycloakInstance | null;
  authenticated: boolean;
  loading: boolean;
  login: () => void;
  logout: () => void;
  keycloakUserId?: string;
  token?: string;
}

const AuthContext = createContext<AuthContextType>({
  keycloak: null,
  authenticated: false,
  loading: true,
  login: () => {},
  logout: () => {},
});

// Global logout bridge
let globalLogout: (() => void) | null = null;
export const setGlobalLogout = (fn: () => void) => (globalLogout = fn);
export const getGlobalLogout = () => globalLogout;

export const useAuth = () => useContext(AuthContext);

// ------------------------------------
// PROVIDER
// ------------------------------------
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const dispatch: AppDispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [keycloakUserId, setKeycloakUserId] = useState<string>();
  const [token, setToken] = useState<string>();

  // -------------------------
  // TOKEN EXPIRY CHECK
  // -------------------------
  const isTokenExpired = (token: any): boolean => {
    if (!token) return true;
    try {
      const { exp } = jwtDecode<{ exp: number }>(token);
      return exp < Date.now() / 1000;
    } catch {
      return true;
    }
  };

  // -------------------------
  // LOGOUT
  // -------------------------
  const logout = useCallback(() => {
    try {
      const url =
        keycloak.createLogoutUrl({
          redirectUri: window.location.origin,
        }) ||
        `${keycloak.authServerUrl}/realms/${keycloak.realm}/protocol/openid-connect/logout?redirect_uri=${window.location.origin}`;

      secureLocalStorage.clear();
      delete (window as any).__KEYCLOAK_INITIALIZED__;

      window.location.href = url;
    } catch {
      secureLocalStorage.clear();
      window.location.href = "/";
    }
  }, []);

  // -------------------------
  // MAIN AUTH EFFECT
  // -------------------------
  useEffect(() => {
    // Avoid double init
    if ((window as any).__KEYCLOAK_INITIALIZED__) return;
    (window as any).__KEYCLOAK_INITIALIZED__ = true;

    keycloak
      .init({
        onLoad: "check-sso",
        checkLoginIframe: true,
        checkLoginIframeInterval: 20,
        silentCheckSsoRedirectUri:
          window.location.origin + "/silent-check-sso.html",
      })
      .then(async (auth) => {
        setAuthenticated(auth);
        setLoading(false);

        if (!auth || !keycloak.tokenParsed) return;

        const userId = keycloak.tokenParsed.sub;
        const userType = keycloak.tokenParsed.usertype;

        setKeycloakUserId(userId);
        setToken(keycloak.token);

        secureLocalStorage.setItem("kc_token", keycloak.token || "");
        secureLocalStorage.setItem(
          "kc_refresh_token",
          keycloak.refreshToken || ""
        );

        dispatch(setKeycloakId(userId || ""));
        secureLocalStorage.setItem("keycloakUserId", userId || "");
        secureLocalStorage.setItem("keycloakUserType", userType);

        let backendLoginSuccess = false;
        let savedStatus: any;

        const storedToken = secureLocalStorage.getItem("accessToken");
        const expired = isTokenExpired(storedToken);

        if (!storedToken || expired) {
          try {
            const response = await RegistrationServices.login(
              userId,
              userType
            );
            const data = response?.data?.data;

            if (data?.token) {
              secureLocalStorage.setItem("accessToken", data.token);
              secureLocalStorage.setItem("tenantId", data.tenantId);
              secureLocalStorage.setItem("userId", data.userId);
              secureLocalStorage.setItem("userType", data.userType);
              secureLocalStorage.setItem("userStatus", data.userStatus);
              secureLocalStorage.setItem("userName", data.userName);

              dispatch(setUserStatus(data.userStatus));
              dispatch(setUserName(data.userName));
              dispatch(setUserType(data.userType));
              dispatch(setAccessToken(data.token));
              dispatch(setUserId(data.userId));
              dispatch(setTenantId(data.tenantId));

              savedStatus = data.userStatus;
              backendLoginSuccess = true;
            }
          } catch {
            logout();
            return;
          }
        } else {
          backendLoginSuccess = true;
          savedStatus = secureLocalStorage.getItem("userStatus");
        }

        // URL cleanup
        const params = new URLSearchParams(window.location.search);
        if (params.has("code") || params.has("session_state")) {
          window.history.replaceState(
            {},
            document.title,
            window.location.pathname
          );
        }

        // Navigation rules
        if (backendLoginSuccess) {
          if (location.pathname === "/" || location.pathname === "/register") {
            if (savedStatus == "1" || savedStatus == "2") {
              navigate("/register");
            } else {
              navigate("/home");
            }
          }
        }

        // -----------------------------
        // TOKEN REFRESH (NO setInterval)
        // -----------------------------
        keycloak.onTokenExpired = () => {
          keycloak
            .updateToken(30)
            .then((refreshed) => {
              if (refreshed) {
                setToken(keycloak.token);
                secureLocalStorage.setItem("kc_token", keycloak.token || "");
              }
            })
            .catch(() => {
              logout();
            });
        };
      })
      .catch(() => setLoading(false));
  }, []);

  // Global logout
  useEffect(() => {
    setGlobalLogout(logout);
  }, [logout]);

  // -------------------------
  // LOGIN
  // -------------------------
  const login = () => {
    keycloak.login({ redirectUri: window.location.origin });
  };

  return (
    <AuthContext.Provider
      value={{
        keycloak,
        authenticated,
        loading,
        login,
        logout,
        keycloakUserId,
        token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
