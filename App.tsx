import { RouterProvider } from "react-router-dom";
import { router } from "@/routes/router";
import { Provider } from "react-redux";
import { store } from "@/redux/store";
import { Bounce, ToastContainer } from "react-toastify";

const App = () => (
  <Provider store={store}>
    <RouterProvider router={router} />
    <ToastContainer
        position="bottom-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick={false}
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        transition={Bounce}
      />
  </Provider>
);

export default App;
