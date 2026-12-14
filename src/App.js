import './App.css';
import {BrowserRouter as Router, Routes, Route} from "react-router-dom"
import Header from './Header'
import Home from './Home'

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/checkout" element={
            <div>
            <Header />
            <h1>Checkout</h1>
            </div>
            }/> {/*Route determines what page loads*/}
          <Route path="/login" element={<h1>Login</h1>}/>
          <Route path="/" element={
            <div>
              <Header />
              <Home />           
            </div>
            }/>
          <Route path="*" element={<h1>404 - Page not found</h1>}/> {/*This is for pages that dont have any routes*/}
        </Routes>
      </div>
    </Router>
  );
}

export default App;
{/*We need react router to be able to access localhost.com/checkout, etc... */}

