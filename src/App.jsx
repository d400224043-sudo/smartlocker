import { useEffect, useMemo, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'smartlocker_lockers'
const FLOW_KEY = 'smartlocker_flow'
const OTP_KEY = 'smartlocker_otp'
const SELECTED_KEY = 'smartlocker_selected'

const defaultLockers = [
  { id: 1, status: 'kosong', pengguna: null, tanggal: null, alamat: null, noHp: null },
  { id: 2, status: 'kosong', pengguna: null, tanggal: null, alamat: null, noHp: null },
  { id: 3, status: 'kosong', pengguna: null, tanggal: null, alamat: null, noHp: null },
  { id: 4, status: 'kosong', pengguna: null, tanggal: null, alamat: null, noHp: null }
]

const loadStorage = (key, fallback) => {
  const value = localStorage.getItem(key)
  if (!value) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

const todayISO = () => new Date().toISOString().split('T')[0]
const randomOtp = () => String(Math.floor(100000 + Math.random() * 900000))
const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

function App() {
  const [route, setRoute] = useState(window.location.hash || '#home')
  const [lockers, setLockers] = useState(() => loadStorage(STORAGE_KEY, defaultLockers))
  const [selectedLocker, setSelectedLocker] = useState(() => Number(localStorage.getItem(SELECTED_KEY)) || null)
  const [flow, setFlow] = useState(() => loadStorage(FLOW_KEY, null))
  const [otp, setOtp] = useState(() => loadStorage(OTP_KEY, null))
  const [form, setForm] = useState({ nama: '', tanggal: todayISO(), alamat: '', noHp: '' })
  const [otpInput, setOtpInput] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [pickupPhone, setPickupPhone] = useState('')
  const [pickupMessage, setPickupMessage] = useState('')
  const [modalLocker, setModalLocker] = useState(null)
  const [timerSeconds, setTimerSeconds] = useState(0)

  const selectedLockerData = useMemo(
    () => lockers.find((locker) => locker.id === selectedLocker) || null,
    [lockers, selectedLocker]
  )

  useEffect(() => {
    const onHashChange = () => setRoute(window.location.hash || '#home')
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lockers))
  }, [lockers])

  useEffect(() => {
    localStorage.setItem(SELECTED_KEY, selectedLocker || '')
  }, [selectedLocker])

  useEffect(() => {
    if (flow) localStorage.setItem(FLOW_KEY, JSON.stringify(flow))
    else localStorage.removeItem(FLOW_KEY)
  }, [flow])

  useEffect(() => {
    if (otp) localStorage.setItem(OTP_KEY, JSON.stringify(otp))
    else localStorage.removeItem(OTP_KEY)
  }, [otp])

  useEffect(() => {
    if (route === '#form' && selectedLocker && flow?.nomor_loker === selectedLocker) {
      setForm({
        nama: flow.nama || '',
        tanggal: flow.tanggal_pakai || todayISO(),
        alamat: flow.alamat || '',
        noHp: flow.noHp || ''
      })
    }
    if (route === '#form' && !selectedLocker) {
      navigate('#home')
    }
    if (route === '#otp' && !flow) {
      navigate('#home')
    }
    if (route === '#success' && !flow) {
      navigate('#home')
    }
  }, [route, selectedLocker, flow])

  useEffect(() => {
    if (route === '#otp' && !otp) {
      createOtp()
    }
  }, [route])

  useEffect(() => {
    if (!otp?.expiresAt) {
      setTimerSeconds(0)
      return
    }

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((otp.expiresAt - Date.now()) / 1000))
      setTimerSeconds(remaining)
      if (remaining <= 0) {
        clearInterval(interval)
      }
    }, 250)

    return () => clearInterval(interval)
  }, [otp])

  const navigate = (hash) => {
    window.location.hash = hash
    setRoute(hash)
    setStatusMessage('')
    setPickupMessage('')
  }

  const openModal = (locker) => setModalLocker(locker)
  const closeModal = () => setModalLocker(null)

  const selectLocker = (locker) => {
    if (locker.status === 'kosong') {
      setSelectedLocker(locker.id)
      navigate('#form')
      return
    }
    openModal(locker)
  }

  const updateForm = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }))
  }

  const createOtp = () => {
    const code = randomOtp()
    const expiresAt = Date.now() + 2 * 60 * 1000
    const nextOtp = { code, expiresAt }
    setOtp(nextOtp)
    return nextOtp
  }

  const submitForm = () => {
    if (!form.nama.trim() || !form.noHp.trim() || !form.alamat.trim() || !form.tanggal) {
      setStatusMessage('Semua kolom harus diisi.')
      return
    }

    const nextFlow = {
      nama: form.nama.trim(),
      noHp: form.noHp.trim(),
      alamat: form.alamat.trim(),
      tanggal_pakai: form.tanggal,
      nomor_loker: selectedLocker
    }

    setFlow(nextFlow)
    createOtp()
    navigate('#otp')
  }

  const verifyOtp = () => {
    if (!otpInput.trim()) {
      setStatusMessage('Masukkan kode OTP.')
      return
    }
    if (!otp?.code) {
      setStatusMessage('Tidak ada OTP. Klik kirim ulang.')
      return
    }
    if (Date.now() > otp.expiresAt) {
      setStatusMessage('OTP telah kadaluarsa.')
      return
    }
    if (otpInput.trim() !== otp.code) {
      setStatusMessage('OTP salah. Coba lagi.')
      return
    }

    const updated = lockers.map((locker) =>
      locker.id === selectedLocker
        ? {
            ...locker,
            status: 'terisi',
            pengguna: flow.nama,
            noHp: flow.noHp,
            tanggal: flow.tanggal_pakai,
            alamat: flow.alamat
          }
        : locker
    )

    setLockers(updated)
    setStatusMessage('OTP valid. Data berhasil disimpan.')
    navigate('#success')
  }

  const resendOtp = () => {
    createOtp()
    setOtpInput('')
    setStatusMessage('OTP baru terkirim.')
  }

  const resetApp = () => {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(FLOW_KEY)
    localStorage.removeItem(OTP_KEY)
    localStorage.removeItem(SELECTED_KEY)
    setLockers(defaultLockers)
    setFlow(null)
    setOtp(null)
    setSelectedLocker(null)
    setForm({ nama: '', tanggal: todayISO(), alamat: '', noHp: '' })
    setOtpInput('')
    setStatusMessage('')
    setPickupPhone('')
    setPickupMessage('')
    navigate('#home')
  }

  const pickupItem = () => {
    if (!pickupPhone.trim()) {
      setPickupMessage('Masukkan nomor HP yang terdaftar.')
      return
    }
    const found = lockers.find((locker) => locker.status === 'terisi' && locker.noHp === pickupPhone.trim())
    if (!found) {
      setPickupMessage('Nomor HP tidak ditemukan.')
      return
    }

    const updated = lockers.map((locker) =>
      locker.id === found.id
        ? { id: locker.id, status: 'kosong', pengguna: null, tanggal: null, alamat: null, noHp: null }
        : locker
    )

    setLockers(updated)
    setPickupMessage(`✅ Berhasil! Loker ${found.id} kini kosong.`)
    setTimeout(() => navigate('#home'), 2200)
  }

  const otpExpired = otp && Date.now() > otp.expiresAt
  const otpTimerLabel = otp ? (timerSeconds > 0 ? `OTP berlaku: ${formatTime(timerSeconds)}` : 'OTP kadaluarsa') : 'Membuat kode OTP...'

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">🔐 Smart Locker</div>
        <div className="top-actions">
          <button type="button" onClick={() => navigate('#home')}>Beranda</button>
          <button type="button" onClick={() => navigate('#select')}>Pilih Loker</button>
          <button type="button" onClick={() => navigate('#pickup')}>Ambil Barang</button>
          <button type="button" onClick={resetApp}>Reset</button>
        </div>
      </header>

      <main className="app-main">
        {route === '#home' && (
          <section className="page page-home">
            <div className="hero-card">
              <div className="hero-tag">Selamat Datang</div>
              <h1 className="hero-title">Smart Locker</h1>
              <p className="hero-copy">
                Sistem penyimpanan barang cepat dan aman. Pilih loker kosong, isi data diri, verifikasi OTP, lalu simpan barang.
              </p>
              <div className="cta-row">
                <button className="btn btn-primary" type="button" onClick={() => navigate('#select')}>
                  Masuk
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => navigate('#pickup')}>
                  Ambil Barang
                </button>
              </div>
              <p className="hero-note">Masuk untuk mengisi data dan menerima password loker. Sudah menitipkan barang? Ambil di sini.</p>
            </div>
            <div className="status-card">
              <div className="status-row">
                <div>
                  <p className="status-label">Loker Tersedia</p>
                  <strong>{lockers.filter((locker) => locker.status === 'kosong').length}</strong>
                </div>
                <div>
                  <p className="status-label">Loker Terisi</p>
                  <strong>{lockers.filter((locker) => locker.status === 'terisi').length}</strong>
                </div>
              </div>
              <div className="status-details">
                {lockers.map((locker) => (
                  <div key={locker.id} className={`status-chip ${locker.status}`}>
                    Loker {locker.id}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {route === '#select' && (
          <section className="page page-select">
            <div className="section-header">
              <div>
                <h2>📦 Pilih Loker</h2>
                <p>Pilih loker yang kosong untuk menitipkan barang.</p>
              </div>
            </div>
            <div className="legend-row">
              <div className="legend-item">
                <span className="legend-badge tersedia" /> Kosong
              </div>
              <div className="legend-item">
                <span className="legend-badge terisi" /> Terisi
              </div>
            </div>
            <div className="locker-grid">
              {lockers.map((locker) => (
                <button
                  key={locker.id}
                  type="button"
                  className={`locker-card ${locker.status}`}
                  onClick={() => selectLocker(locker)}
                >
                  <strong>{locker.id}</strong>
                  <span>{locker.status === 'kosong' ? 'Tersedia' : 'Terisi'}</span>
                </button>
              ))}
            </div>
            <div className="note-box">Tekan loker kosong untuk memilih. Loker terisi menampilkan detail penghuni.</div>
          </section>
        )}

        {route === '#form' && selectedLockerData && (
          <section className="page page-form">
            <div className="section-header">
              <div>
                <h2>📝 Isi Data Diri</h2>
                <p>Lengkapi data berikut untuk menempatkan barang di loker.</p>
              </div>
              <div className="selected-box">Loker dipilih: <strong>{selectedLockerData.id}</strong></div>
            </div>

            <div className="field-grid">
              <label>
                Nama Lengkap
                <input value={form.nama} onChange={(event) => updateForm('nama', event.target.value)} placeholder="Masukkan nama lengkap" />
              </label>
              <label>
                Nomor HP
                <input value={form.noHp} onChange={(event) => updateForm('noHp', event.target.value)} placeholder="08123456789" type="tel" />
              </label>
              <label>
                Tanggal Pemakaian
                <input value={form.tanggal} onChange={(event) => updateForm('tanggal', event.target.value)} type="date" />
              </label>
              <label className="full-width">
                Alamat
                <textarea value={form.alamat} onChange={(event) => updateForm('alamat', event.target.value)} rows={4} placeholder="Masukkan alamat lengkap" />
              </label>
            </div>

            {statusMessage && <div className="alert-message">{statusMessage}</div>}

            <div className="button-row">
              <button className="btn btn-secondary" type="button" onClick={() => navigate('#select')}>
                ← Kembali
              </button>
              <button className="btn btn-primary" type="button" onClick={submitForm}>
                Lanjutkan →
              </button>
            </div>
          </section>
        )}

        {route === '#otp' && (
          <section className="page page-otp">
            <div className="section-header">
              <div>
                <h2>🔐 Verifikasi OTP</h2>
                <p>Masukkan kode OTP yang tampil di bawah.</p>
              </div>
            </div>

            <div className="otp-card">
              <div className="info-box">Nomor HP: <strong>{flow?.noHp || '-'}</strong></div>
              <div className="otp-code">{otp?.code || '------'}</div>
              <div className="timer-line">{otpTimerLabel}</div>
              <input
                value={otpInput}
                onChange={(event) => setOtpInput(event.target.value)}
                type="text"
                maxLength={6}
                placeholder="Masukkan OTP"
              />
              {statusMessage && <div className="alert-message">{statusMessage}</div>}
              <div className="button-row">
                <button className="btn btn-secondary" type="button" onClick={() => navigate('#form')}>
                  ← Kembali
                </button>
                <button className="btn btn-primary" type="button" onClick={verifyOtp}>
                  Verifikasi
                </button>
              </div>
              <button className="btn btn-tertiary" type="button" onClick={resendOtp}>
                Kirim Ulang OTP
              </button>
            </div>
          </section>
        )}

        {route === '#success' && flow && (
          <section className="page page-success">
            <div className="success-card">
              <div className="success-icon">✅</div>
              <h2>Pendaftaran Berhasil!</h2>
              <p>Data Anda telah tersimpan. Silakan simpan barang ke dalam loker.</p>
              <div className="result-grid">
                <div>
                  <span>Nama</span>
                  <strong>{flow.nama}</strong>
                </div>
                <div>
                  <span>Loker</span>
                  <strong>{flow.nomor_loker}</strong>
                </div>
                <div>
                  <span>Tanggal</span>
                  <strong>{flow.tanggal_pakai}</strong>
                </div>
                <div>
                  <span>Nomor HP</span>
                  <strong>{flow.noHp}</strong>
                </div>
              </div>
              <button className="btn btn-primary" type="button" onClick={handleBackHome}>
                Kembali ke Halaman Utama
              </button>
            </div>
          </section>
        )}

        {route === '#pickup' && (
          <section className="page page-pickup">
            <div className="section-header">
              <div>
                <h2>📤 Ambil Barang</h2>
                <p>Masukkan nomor HP yang terdaftar untuk mengosongkan loker.</p>
              </div>
            </div>
            <div className="pickup-card">
              <input
                value={pickupPhone}
                onChange={(event) => setPickupPhone(event.target.value)}
                type="tel"
                placeholder="08123456789"
              />
              <button className="btn btn-primary" type="button" onClick={pickupItem}>
                Ambil Barang
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => navigate('#home')}>
                ← Kembali
              </button>
              {pickupMessage && <div className="alert-message">{pickupMessage}</div>}
            </div>
          </section>
        )}
      </main>

      <footer className="app-footer">@Smart Locker_Tugas Akhir Osa</footer>

      {modalLocker && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box" onClick={(event) => event.stopPropagation()}>
            <h3>Loker Terisi</h3>
            <p>Informasi penghuni loker {modalLocker.id}.</p>
            <div className="modal-row">
              <span>Nama</span>
              <strong>{modalLocker.pengguna || '-'}</strong>
            </div>
            <div className="modal-row">
              <span>Alamat</span>
              <strong>{modalLocker.alamat || '-'}</strong>
            </div>
            <button className="btn btn-primary" type="button" onClick={closeModal}>
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
