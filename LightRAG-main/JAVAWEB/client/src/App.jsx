import { useState } from 'react'
import './App.css'
import backgroundImg from './assets/background.png'
import PatientConsultation from './components/PatientConsultation'
import DoctorPortal from './components/DoctorPortal'

function App() {
  const [currentPage, setCurrentPage] = useState('home')

  const renderContent = () => {
    switch (currentPage) {
      case 'home':
        return (
          <div className="hero-container" style={{ backgroundImage: `url(${backgroundImg})` }}>
            <div className="glassmorphism-card">
              <h1 className="system-title">AI辅助医疗系统</h1>
              <div className="nav-buttons">
                <div className="nav-card patient-card" onClick={() => setCurrentPage('patient')}>
                  <div className="card-content">
                    <h2>患者问诊</h2>
                    <p>智能问诊 · 病情分析 · 就医指导</p>
                  </div>
                </div>
                <div className="nav-card doctor-card" onClick={() => setCurrentPage('doctor')}>
                  <div className="card-content">
                    <h2>医生入口</h2>
                    <p>智能诊断 · 治疗方案 · 病历管理</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      case 'patient':
        return <PatientConsultation />
      case 'doctor':
        return <DoctorPortal />
      default:
        return null
    }
  }

  return (
    <div className="app">
      {renderContent()}
    </div>
  )
}

export default App
