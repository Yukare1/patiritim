import AVFoundation
import Foundation
import Observation
import os

// MARK: - Real AVAudioEngine Native Synthesizer (Clicker, Doorbell, Pink Noise & Puppy Heartbeat)

private struct LullabyMixParams: Sendable {
    var pinkEnabled: Bool = false
    var heartbeatEnabled: Bool = false
    var purrEnabled: Bool = false
    var pinkVolume: Float = 0.45
    var heartbeatVolume: Float = 0.65
    var purrVolume: Float = 0.60
}

private final class RealTimeAudioDSP: @unchecked Sendable {
    private let paramsLock = OSAllocatedUnfairLock(initialState: LullabyMixParams())

    // Owned exclusively by the audio render thread
    private var b0: Float = 0
    private var b1: Float = 0
    private var b2: Float = 0
    private var b3: Float = 0
    private var b4: Float = 0
    private var b5: Float = 0
    private var b6: Float = 0
    private var rngState: UInt32 = 0x1234_5678
    private var heartbeatSampleIndex: Double = 0
    private var purrSampleIndex: Double = 0

    func update(_ transform: @Sendable (inout LullabyMixParams) -> Void) {
        paramsLock.withLock { transform(&$0) }
    }

    func render(frameCount: Int, sampleRate: Double, bufferList: UnsafeMutableAudioBufferListPointer) {
        let params = paramsLock.withLock { $0 }
        let anyActive = params.pinkEnabled || params.heartbeatEnabled || params.purrEnabled
        let beatPeriodSamples = sampleRate * (60.0 / 68.0) // 68 BPM warm littermate heartbeat
        let purrBreathSamples = sampleRate * 2.4 // gentle 2.4s inhale/exhale cat purr cycle

        for frame in 0..<frameCount {
            var sample: Float = 0

            if anyActive {
                if params.pinkEnabled {
                    // Paul Kellet pink noise filter
                    rngState = rngState &* 1664525 &+ 1013904223
                    let white = (Float(rngState & 0xFFFF) / 32768.0) - 1.0
                    b0 = 0.99886 * b0 + white * 0.0555179
                    b1 = 0.99332 * b1 + white * 0.0750759
                    b2 = 0.96900 * b2 + white * 0.1538520
                    b3 = 0.86650 * b3 + white * 0.3104856
                    b4 = 0.55000 * b4 + white * 0.5329522
                    b5 = -0.7616 * b5 - white * 0.0168980
                    let pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.048
                    b6 = white * 0.115926
                    sample += pink * params.pinkVolume
                }

                if params.heartbeatEnabled {
                    let phaseSec = heartbeatSampleIndex / sampleRate
                    var beatVal: Float = 0

                    // Primary "lub" (0.00s - 0.12s): warm 58 Hz damped sine
                    if phaseSec < 0.12 {
                        let env = sin(phaseSec / 0.12 * .pi) * exp(-phaseSec * 14.0)
                        beatVal += Float(sin(2.0 * .pi * 58.0 * phaseSec) * env) * 0.72
                    }
                    // Secondary "dub" (0.22s - 0.33s): slightly higher 72 Hz damped sine
                    if phaseSec >= 0.22 && phaseSec < 0.33 {
                        let t2 = phaseSec - 0.22
                        let env = sin(t2 / 0.11 * .pi) * exp(-t2 * 16.0)
                        beatVal += Float(sin(2.0 * .pi * 72.0 * t2) * env) * 0.50
                    }

                    sample += beatVal * params.heartbeatVolume
                    heartbeatSampleIndex += 1
                    if heartbeatSampleIndex >= beatPeriodSamples {
                        heartbeatSampleIndex -= beatPeriodSamples
                    }
                }

                if params.purrEnabled {
                    let t = purrSampleIndex / sampleRate
                    // Warm 26 Hz feline purr fundamental + 52 Hz harmonic with slow breathing modulation
                    let breathEnv = 0.55 + 0.45 * sin(2.0 * .pi * t / 2.4)
                    let rumble = sin(2.0 * .pi * 26.0 * t) * 0.65 + sin(2.0 * .pi * 52.0 * t) * 0.25 + sin(2.0 * .pi * 78.0 * t) * 0.10
                    sample += Float(rumble * breathEnv) * 0.52 * params.purrVolume
                    purrSampleIndex += 1
                    if purrSampleIndex >= purrBreathSamples * 10 {
                        purrSampleIndex -= purrBreathSamples * 10
                    }
                }
            }

            let clamped = max(-0.92, min(0.92, sample))
            for buf in bufferList {
                if let ptr = buf.mData?.assumingMemoryBound(to: Float.self) {
                    ptr[frame] = clamped
                }
            }
        }
    }
}

@Observable
@MainActor
public final class SoundEngine {
    public static let shared = SoundEngine()

    public var clickerRepsToday: Int = 0
    public var isPinkNoisePlaying: Bool = false
    public var isHeartbeatPlaying: Bool = false
    public var isPurrPlaying: Bool = false
    public var pinkVolume: Float = 0.50 {
        didSet {
            let v = pinkVolume
            dsp.update { $0.pinkVolume = v }
        }
    }
    public var heartbeatVolume: Float = 0.68 {
        didSet {
            let v = heartbeatVolume
            dsp.update { $0.heartbeatVolume = v }
        }
    }
    public var purrVolume: Float = 0.62 {
        didSet {
            let v = purrVolume
            dsp.update { $0.purrVolume = v }
        }
    }
    public var selectedTimerMinutes: Int = 30 // 0 = continuous
    public var timerSecondsRemaining: Int = 0
    public var lastBellTapAt: Date?

    public var isLullabyActive: Bool {
        isPinkNoisePlaying || isHeartbeatPlaying || isPurrPlaying
    }

    private let engine = AVAudioEngine()
    private let sfxPlayer = AVAudioPlayerNode()
    private var lullabyNode: AVAudioSourceNode?
    private let dsp = RealTimeAudioDSP()
    private var clickBuffer: AVAudioPCMBuffer?
    private var bellBuffer: AVAudioPCMBuffer?
    private var isEngineConfigured = false
    private var sleepTimerTask: Task<Void, Never>?

    private init() {
        clickerRepsToday = UserDefaults.standard.integer(forKey: "pawpulse_clicker_reps_v1")
    }

    private func ensureEngineStarted() {
        if !isEngineConfigured {
            configureAudioSession()
            let sampleRate: Double = 44_100
            guard let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1) else { return }

            let dspRef = dsp
            let sourceNode = AVAudioSourceNode(format: format) { _, _, frameCount, audioBufferList -> OSStatus in
                let ablPointer = UnsafeMutableAudioBufferListPointer(audioBufferList)
                dspRef.render(frameCount: Int(frameCount), sampleRate: sampleRate, bufferList: ablPointer)
                return noErr
            }

            engine.attach(sfxPlayer)
            engine.attach(sourceNode)
            engine.connect(sfxPlayer, to: engine.mainMixerNode, format: format)
            engine.connect(sourceNode, to: engine.mainMixerNode, format: format)

            self.lullabyNode = sourceNode
            self.clickBuffer = synthesizeClickerBuffer(format: format)
            self.bellBuffer = synthesizeDoorbellBuffer(format: format)
            self.isEngineConfigured = true
        }

        if !engine.isRunning {
            try? engine.start()
        }
    }

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try? session.setActive(true)
    }

    // MARK: - Crisp Metallic Training Clicker

    public func triggerClicker() {
        ensureEngineStarted()
        HapticsManager.shared.clickerSnap()
        clickerRepsToday += 1
        UserDefaults.standard.set(clickerRepsToday, forKey: "pawpulse_clicker_reps_v1")

        if let buffer = clickBuffer {
            sfxPlayer.stop()
            sfxPlayer.scheduleBuffer(buffer, at: nil, options: [])
            sfxPlayer.play()
        }
    }

    public func resetClickerReps() {
        clickerRepsToday = 0
        UserDefaults.standard.set(0, forKey: "pawpulse_clicker_reps_v1")
        HapticsManager.shared.gentleTap()
    }

    // MARK: - Potty Doorbell Chime

    public func ringPottyBell() {
        ensureEngineStarted()
        HapticsManager.shared.gentleTap()
        lastBellTapAt = Date()

        if let buffer = bellBuffer {
            sfxPlayer.stop()
            sfxPlayer.scheduleBuffer(buffer, at: nil, options: [])
            sfxPlayer.play()
        }
    }

    // MARK: - Pink Noise & Puppy Heartbeat Crate Lullaby

    public func togglePinkNoise() {
        isPinkNoisePlaying.toggle()
        syncLullabyState()
    }

    public func toggleHeartbeat() {
        isHeartbeatPlaying.toggle()
        syncLullabyState()
    }

    public func togglePurr() {
        isPurrPlaying.toggle()
        syncLullabyState()
    }

    public func stopLullaby() {
        isPinkNoisePlaying = false
        isHeartbeatPlaying = false
        isPurrPlaying = false
        syncLullabyState()
    }

    public func setTimerMinutes(_ minutes: Int) {
        selectedTimerMinutes = minutes
        if isLullabyActive {
            restartSleepTimer()
        } else {
            timerSecondsRemaining = minutes * 60
        }
    }

    private func syncLullabyState() {
        let pink = isPinkNoisePlaying
        let heart = isHeartbeatPlaying
        let purr = isPurrPlaying
        let pVol = pinkVolume
        let hVol = heartbeatVolume
        let cVol = purrVolume
        dsp.update { params in
            params.pinkEnabled = pink
            params.heartbeatEnabled = heart
            params.purrEnabled = purr
            params.pinkVolume = pVol
            params.heartbeatVolume = hVol
            params.purrVolume = cVol
        }

        if pink || heart || purr {
            ensureEngineStarted()
            restartSleepTimer()
        } else {
            sleepTimerTask?.cancel()
            sleepTimerTask = nil
            timerSecondsRemaining = 0
        }
        HapticsManager.shared.gentleTap()
    }

    private func restartSleepTimer() {
        sleepTimerTask?.cancel()
        guard selectedTimerMinutes > 0 else {
            timerSecondsRemaining = 0
            return
        }
        timerSecondsRemaining = selectedTimerMinutes * 60
        sleepTimerTask = Task { [weak self] in
            while let self, !Task.isCancelled, self.timerSecondsRemaining > 0 {
                try? await Task.sleep(for: .seconds(1))
                if Task.isCancelled { break }
                self.timerSecondsRemaining = max(0, self.timerSecondsRemaining - 1)
                if self.timerSecondsRemaining == 0 {
                    self.stopLullaby()
                    break
                }
            }
        }
    }

    // MARK: - Pure DSP Waveform Synthesis (Zero Bundled Audio Files Required)

    private func synthesizeClickerBuffer(format: AVAudioFormat) -> AVAudioPCMBuffer? {
        let sr = format.sampleRate
        let duration = 0.075
        let frames = AVAudioFrameCount(sr * duration)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames) else { return nil }
        buffer.frameLength = frames
        guard let channel = buffer.floatChannelData?[0] else { return nil }

        for i in 0..<Int(frames) {
            let t = Double(i) / sr
            var val = 0.0
            // First snap (press)
            if t < 0.018 {
                let env = exp(-t * 280.0)
                val += (sin(2.0 * .pi * 2450.0 * t) * 0.6 + sin(2.0 * .pi * 4900.0 * t) * 0.4) * env
            }
            // Second snap (release spring)
            if t >= 0.028 && t < 0.055 {
                let t2 = t - 0.028
                let env = exp(-t2 * 250.0)
                val += (sin(2.0 * .pi * 2850.0 * t2) * 0.55 + sin(2.0 * .pi * 5400.0 * t2) * 0.35) * env * 0.85
            }
            channel[i] = Float(max(-0.95, min(0.95, val)))
        }
        return buffer
    }

    private func synthesizeDoorbellBuffer(format: AVAudioFormat) -> AVAudioPCMBuffer? {
        let sr = format.sampleRate
        let duration = 0.95
        let frames = AVAudioFrameCount(sr * duration)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames) else { return nil }
        buffer.frameLength = frames
        guard let channel = buffer.floatChannelData?[0] else { return nil }

        for i in 0..<Int(frames) {
            let t = Double(i) / sr
            var val = 0.0

            // Note 1: E5 (659.25 Hz) warm brass bell with harmonic overtone
            if t < 0.45 {
                let attack = min(1.0, t / 0.008)
                let env = attack * exp(-t * 6.5)
                val += (sin(2.0 * .pi * 659.25 * t) * 0.65 + sin(2.0 * .pi * 1318.5 * t) * 0.25) * env * 0.65
            }
            // Note 2: C5 (523.25 Hz) warm resolution chime
            if t >= 0.22 {
                let t2 = t - 0.22
                let attack = min(1.0, t2 / 0.010)
                let env = attack * exp(-t2 * 4.8)
                val += (sin(2.0 * .pi * 523.25 * t2) * 0.70 + sin(2.0 * .pi * 1046.5 * t2) * 0.22) * env * 0.72
            }
            channel[i] = Float(max(-0.95, min(0.95, val)))
        }
        return buffer
    }
}
