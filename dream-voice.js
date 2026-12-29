// Each Dream dialog owns one consent prompt and at most one microphone session.
function dreamVoice(d, L, onCommand) {
  const mic = d.querySelector('#ntMic'), hint = d.querySelector('#ntHint')
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  const Context = window.AudioContext || window.webkitAudioContext
  const local = !!(navigator.mediaDevices?.getUserMedia && Context && window.Worker && window.WebAssembly)
  const native = !!Speech && window.isSecureContext
  const commands = '“Durdur” · “Başlat” · “Yeni hikâye”'
  const denied = L('Tarayıcının site ayarlarından mikrofona izin verip tekrar dene.', 'Allow the microphone in your browser’s site settings and retry.')
  const failed = L('Sesli komutlar açılamadı. Bağlantını kontrol edip tekrar dene.', 'Could not enable voice commands. Check your connection and retry.')
  const unsupported = L('Mikrofon için sayfayı Chrome veya Safari’de aç. Düğmelerle dinleyebilirsin.', 'Open this page in Chrome or Safari to use the microphone. You can still use the buttons.')
  let session = null
  const active = s => session === s && d.open && d.isConnected && !document.hidden
  const stopTracks = stream => stream?.getTracks().forEach(track => track.stop())

  function idle(reason = '') {
    const s = session
    session = null
    if (s) {
      clearTimeout(s.timeout)
      clearTimeout(s.retry)
      stopTracks(s.stream)
      if (s.browser) {
        s.browser.onstart = s.browser.onresult = s.browser.onerror = s.browser.onend = null
        try { s.browser.abort() } catch {}
      }
      s.source?.disconnect()
      if (s.node) {
        if (s.node.port) s.node.port.close()
        else s.node.onaudioprocess = null
        s.node.disconnect()
      }
      s.context?.close().catch(() => {})
      s.script?.remove()
      // Terminating the dedicated worker also cancels model loading and queued buffers.
      s.model?.worker.terminate()
    }
    mic.setAttribute('aria-pressed', 'false')
    mic.disabled = !local && !native
    mic.textContent = mic.disabled ? L('Sesli komut kullanılamıyor','Voice unavailable') : L('Sesli komutları aç','Enable voice commands')
    hint.textContent = reason || (mic.disabled ? unsupported : commands)
  }

  function listening(s) {
    if (!active(s)) return
    clearTimeout(s.timeout)
    mic.textContent = L('Dinliyor · Kapat','Listening · Turn off')
    hint.textContent = commands
  }

  function dispatch(s, text) {
    if (!active(s)) return
    const word = text.normalize('NFC').toLocaleLowerCase('tr').trim().replace(/[.?!,]+$/u,'').trim().replace(/\s+/gu,' ').replaceAll('â','a')
    if (['başlat','durdur','yeni hikaye'].includes(word)) onCommand(word)
  }

  // Extra non-action words reduce forced matches on everyday speech or the narrator.
  // Only complete, high-confidence utterances can reach dispatch. No transcript is kept.
  const grammar = ['durdur','başlat','yeni hikaye','[unk]', ...(
    'bu bir ve lütfen hikayeyi güzel hayır evet şimdi bunu oku başlatma durdurma sonraki ' +
    'istiyorum anlat bana ben var nasıl merhaba tamam başka daha değil gün neden çok bugün ' +
    'hava hikayeler hikayesi geri devam teşekkür ederim ne yap mı ama sen sonra önce dur ' +
    'dinle kapat yok olsun ver geç o şu öyle için ile şey beni peki senin durma size kaç ' +
    'iyi bize bunlar onlar kere olan bunun olduğu gibi geldi tüm ki her aynı zaman birşey ' +
    'kadar biz siz günler sabah gece akşam yıldız rüya yeniden sadece oldu ders dersler ' +
    'ses mikrofonu çal mi git misin yine ya sana onu hadi gel olabilir şart şeyler iç dış ' +
    'tek hepsi ev yer on son kendi iki üç dört tam kal yapıyorum ediyor sor birden bak ' +
    'onun bol küçük herhangi sesini yavaş öğrenmek başlatır başlasın dinlemek dinliyorum ' +
    'durdurmak aç de da dağ ay duydum su ışık ağaç en sene güneş varsa bitti yol hem iş ' +
    'birisi hala ara bırak bul oysa hiç bütün ilk yılda genelde herkes cevap bazen haydi ' +
    'hikayede yolcu biraz birazdan doğal yağmur anlamak doğru zamanı zamanında eder can ' +
    'serin anlatmak yatmak artık geçmek konuşma benim musun uyku uyumak olacak kitabı ' +
    'kitap hayat sonuç duyma evi az yakında yüzme cinsi fragmanı etmeni etmek işte emek ' +
    'adım konuş konuşmak içinde başta '
  ).trim().split(' ')]
  async function connectAudio(s) {
    const ctx = s.context, rec = new s.model.KaldiRecognizer(ctx.sampleRate, JSON.stringify(grammar))
    rec.on('error', () => { if (active(s)) idle(failed) })
    rec.setWords(true)
    rec.on('result', ({result}) => {
      if (!active(s) || !result?.result?.length) return
      const words = result.result
      if (words.some(w => !(w.conf >= .80)) || words[words.length-1].end - words[0].start < .24) return
      dispatch(s, result.text)
    })
    if (ctx.audioWorklet && window.AudioWorkletNode) {
      try {
        await ctx.audioWorklet.addModule('dream-mic-worklet.js?v=1.26.2')
        if (!active(s)) return
        s.node = new AudioWorkletNode(ctx, 'dream-mic', {numberOfInputs:1, numberOfOutputs:0})
        s.node.port.onmessage = e => { if (active(s)) rec.acceptWaveformFloat(e.data, ctx.sampleRate) }
        s.node.onprocessorerror = () => { if (active(s)) idle(failed) }
      } catch { /* older WebViews can use the fallback below */ }
    }
    if (!active(s)) return
    if (!s.node) {
      s.node = ctx.createScriptProcessor(2048,1,1)
      s.node.onaudioprocess = e => { if (active(s)) rec.acceptWaveform(e.inputBuffer) }
      s.node.connect(ctx.destination)
    }
    if (ctx.state !== 'running') await ctx.resume()
    if (!active(s)) return
    if (s.stream.getAudioTracks()[0].readyState === 'ended') return idle(L('Mikrofon kapandı.','Microphone disconnected.'))
    s.source = ctx.createMediaStreamSource(s.stream)
    s.source.connect(s.node)
    s.stream.getAudioTracks()[0].enabled = true
    listening(s)
  }

  async function onDevice(s) {
    const fail = () => { if (session === s) idle(failed) }
    try {
      try { s.context = new Context({sampleRate:16000}) }
      catch { s.context = new Context() }
      s.context.resume().catch(fail)
      const stream = await navigator.mediaDevices.getUserMedia({video:false, audio:{
        channelCount:1, echoCancellation:true, noiseSuppression:true, autoGainControl:true
      }})
      if (!active(s)) { stopTracks(stream); return }
      s.stream = stream
      const track = stream.getAudioTracks()[0]
      if (!track || track.readyState === 'ended') return idle(L('Mikrofon bulunamadı.','No microphone found.'))
      track.enabled = false
      track.onended = () => { if (session === s) idle(L('Mikrofon kapandı.','Microphone disconnected.')) }
      hint.textContent = L('Türkçe komutlar yükleniyor…','Loading Turkish commands…')
      mic.textContent = L('Hazırlanıyor · İptal','Preparing · Cancel')
      s.timeout = setTimeout(fail, 150000)
      const loadModel = () => {
        if (!active(s)) return
        try {
          const model = s.model = new window.Vosk.Model(new URL('voice-tr/model.tar.gz',document.baseURI).href, -1)
          model.worker.addEventListener('error', fail)
          model.on('error', fail)
          model.on('load', msg => {
            if (!msg.result) return fail()
            if (active(s)) connectAudio(s).catch(fail)
          })
        } catch { fail() }
      }
      if (window.Vosk) return loadModel()
      const script = s.script = document.createElement('script')
      script.src = 'voice-tr/vosk.js'
      script.onload = loadModel
      script.onerror = fail
      document.head.append(script)
    } catch (e) {
      if (session !== s) return
      if (['NotAllowedError','SecurityError'].includes(e.name)) idle(denied)
      else if (e.name === 'NotSupportedError') idle(unsupported)
      else if (['NotFoundError','NotReadableError','AbortError'].includes(e.name))
        idle(L('Mikrofon meşgul veya bağlı değil.','The microphone is busy or disconnected.'))
      else fail()
    }
  }

  // Browser speech services are used only when explicitly selected.
  function browserListen(s) {
    if (!active(s)) return
    try {
      const r = s.browser = new Speech()
      r.lang = 'tr-TR'
      r.interimResults = false
      r.continuous = true
      r.maxAlternatives = 1
      const began = Date.now()
      const current = () => active(s) && s.browser === r
      r.onstart = () => { if (current()) listening(s) }
      r.onresult = e => {
        if (!current()) return
        s.rapid = 0
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const result = e.results[i]
          if (result.isFinal && result[0]) dispatch(s, result[0].transcript)
        }
      }
      r.onerror = e => {
        if (!current() || e.error === 'no-speech') return
        idle(e.error === 'not-allowed' ? denied : local ?
          L('Tarayıcı dinleyemedi. Cihazda tanımayı deneyebilirsin.', 'Browser speech failed. Try on-device recognition.') : failed)
      }
      r.onend = () => {
        if (!current()) return
        clearTimeout(s.timeout)
        s.browser = null
        s.rapid = Date.now()-began < 1000 ? s.rapid+1 : 0
        if (s.rapid >= 3) return idle(failed)
        s.retry = setTimeout(() => browserListen(s), 350)
      }
      s.timeout = setTimeout(() => { if (current()) idle(failed) }, 30000)
      r.start()
    } catch { if (session === s) idle(failed) }
  }

  const prompt = document.createElement('dialog')
  prompt.id = 'dreamConsent'
  prompt.dataset.language = ''
  prompt.setAttribute('aria-labelledby','dcTitle')
  prompt.setAttribute('aria-describedby','dcInfo dcUse')
  prompt.innerHTML = '<div aria-hidden="true" class="dcMoon">☾</div><h2 id="dcTitle">' +
    L('Mikrofonu açalım mı?', 'Enable microphone?') + '</h2><p id="dcInfo">' +
    L('Mikrofon yalnızca Rüya Modu açıkken bu üç komutu dinler.', 'While Dream mode is open, say one of these Turkish commands.') +
    '</p><strong lang="tr">'+commands+'</strong><p id="dcUse"></p>' +
    '<button type="button" id="dcYes"></button><button type="button" id="dcNo"></button>'
  const yes = prompt.querySelector('#dcYes'), no = prompt.querySelector('#dcNo')
  const info = prompt.querySelector('#dcUse')
  const online = L('Ses çevrim içi işlenebilir.', 'Your browser may process audio online.')
  info.textContent = local ? L('Sesin cihazında işlenir ve kaydedilmez. İlk kullanımda yaklaşık 43 MB indirilir.', 'Audio stays on this device and is never saved. First download is about 43 MB.') : native ? online : unsupported
  yes.textContent = local ? L('İzin ver · Cihazda tanı', 'Allow · On this device') : L('İzin ver', 'Allow')
  if (!local && !native) {
    yes.remove()
    prompt.querySelector('#dcTitle').textContent = L('Mikrofona erişilemiyor','Microphone unavailable')
    prompt.setAttribute('aria-describedby','dcUse')
    prompt.querySelector('#dcInfo').remove()
    prompt.querySelector('strong').remove()
  }
  if (local && native) {
    const alternative = document.createElement('button')
    alternative.type = 'button'
    alternative.id = 'dcWeb'
    alternative.textContent = L('Tarayıcıyla kullan', 'Use browser speech')
    const note = document.createElement('small')
    note.textContent = online
    alternative.append(note)
    alternative.onclick = () => enable(false)
    no.before(alternative)
  }
  no.textContent = local || native ? L('Şimdi değil','Not now') : L('Düğmelerle devam et','Use playback buttons')
  d.append(prompt)
  function dismiss() { if (prompt.open) prompt.close() }
  function enable(useLocal) {
    if (!d.open || document.hidden || session || !prompt.open) return
    dismiss()
    const s = session = {rapid:0}
    mic.setAttribute('aria-pressed','true')
    mic.textContent = L('İzin bekleniyor · İptal','Waiting · Cancel')
    hint.textContent = L('İstenirse tarayıcıda mikrofon izni ver.', 'Allow microphone access if prompted.')
    if (useLocal) onDevice(s)
    else browserListen(s)
  }
  function ask() { if (!prompt.open && d.open) prompt.showModal() }
  yes.onclick = () => enable(local)
  no.onclick = dismiss
  prompt.onkeydown = e => e.stopPropagation()
  prompt.oncancel = e => { e.preventDefault(); dismiss() }
  mic.onclick = () => session ? idle() : ask()
  function halt() { idle() }
  function visibility() { if (document.hidden) halt() }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', halt)
  d.addEventListener('cancel', halt)
  d.addEventListener('close', () => {
    idle()
    dismiss()
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', halt)
  }, {once:true})
  idle()
  ask()
  return idle
}
