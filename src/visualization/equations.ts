/** Presentation-only TeX. Numerical physics lives exclusively in science/. */
export const equations = {
  coordinates: String.raw`\mathbf p_0=(d\sin b,\ h_0,\ d\cos b)`,
  velocity: String.raw`\mathbf v_0=v_0\begin{pmatrix}-\cos\theta\sin(b+\phi)\\\sin\theta\\-\cos\theta\cos(b+\phi)\end{pmatrix}`,
  horizontal: "d(t) = v_0\\cos\\theta\\,t",
  vertical: "y(t) = h_0 + v_0\\sin\\theta\\,t - \\frac{1}{2}gt^2",
  entry: String.raw`\alpha=\operatorname{atan2}(gt_c-v_0\sin\theta,\ v_0\cos\theta)`,
  eliminateTime: String.raw`\begin{aligned}
    t_d &= \frac{d}{v_0\cos\theta} \\
    \Delta h &= d\tan\theta-\frac{g d^2}{2v_0^2\cos^2\theta}
  \end{aligned}`,
  required:
    "v_0 = \\sqrt{\\frac{g d^2}{2\\cos^2\\theta\\left(d\\tan\\theta-\\Delta h\\right)}}",
  tangentForm: String.raw`v_0^2=\frac{g d^2}{2}\,\frac{1+u^2}{du-\Delta h},\qquad u=\tan\theta`,
  optimality: String.raw`\begin{aligned}
    0&=2u(du-\Delta h)-d(1+u^2)\\
     &=du^2-2\Delta h\,u-d
  \end{aligned}`,
  angle:
    "\\theta^{\\star}=\\arctan\\!\\left(\\frac{\\Delta h+\\sqrt{d^2+\\Delta h^2}}{d}\\right)",
  minimum:
    "v_{\\min}=\\sqrt{g\\left(\\Delta h+\\sqrt{d^2+\\Delta h^2}\\right)}",
  sphere: "\\sqrt{x(t_c)^2+z(t_c)^2}<R_{\\mathrm{inner}}-r_{\\mathrm{ball}}",
  rimClearance: String.raw`\begin{aligned}
    \rho &= \sqrt{x^2+z^2}\\
    s &= \sqrt{(\rho-R_c)^2+(y-y_c)^2} - (r+w)
  \end{aligned}`,
  normalImpulse: String.raw`J_n=-m(1+e)(\mathbf v\cdot\mathbf n)`,
  angularImpulse: String.raw`\begin{aligned}
    \lVert\mathbf J_t\rVert&\le\mu J_n\\
    \Delta\mathbf v&=\mathbf J/m\\
    \Delta\boldsymbol\omega&=I^{-1}(\mathbf r_c\times\mathbf J_t)
  \end{aligned}`,
  error:
    "\\begin{aligned}\\theta_{\\mathrm{actual}}&=\\theta_{\\mathrm{intended}}+\\varepsilon_{\\theta}\\\\v_{\\mathrm{actual}}&=v_{\\mathrm{intended}}+\\varepsilon_v\\\\\\phi_{\\mathrm{actual}}&=\\phi_{\\mathrm{intended}}+\\varepsilon_{\\phi}\\end{aligned}",
  normal: "\\varepsilon_i\\sim\\mathcal{N}(0,\\sigma_i^2)",
  correlation: String.raw`\begin{aligned}
    \varepsilon_\theta&=\sigma_\theta Z_1\\
    \varepsilon_v&=\sigma_v(\rho Z_1+\sqrt{1-\rho^2}\,Z_2)\\
    \varepsilon_\phi&=\sigma_\phi Z_3
  \end{aligned}`,
  covariance: String.raw`\Sigma=\begin{pmatrix}
    \sigma_\theta^2 & \rho\sigma_\theta\sigma_v & 0\\
    \rho\sigma_\theta\sigma_v & \sigma_v^2 & 0\\
    0&0&\sigma_\phi^2
  \end{pmatrix}`,
  probability:
    "\\widehat{p}=\\frac{\\text{clean baskets}}{\\text{simulated shots}}",
  reboundBounds: String.raw`\left[\frac{k}{N},\ \frac{k+u}{N}\right]`,
} as const;
