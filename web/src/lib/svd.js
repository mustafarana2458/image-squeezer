/**
 * Thin SVD for image matrices, written for speed on flat typed arrays.
 *
 * Strategy (for an m x n matrix A with m >= n, transposing first if needed):
 *   1. Gram matrix        G = AᵀA                    (n x n, symmetric PSD)
 *   2. Eigen-decompose    G = V Λ Vᵀ                 (Householder tridiagonalisation + implicit QL)
 *   3. Singular values    σᵢ = √λᵢ                   (sorted descending)
 *   4. Left factor        W = A V  (= U Σ)
 *
 * We never divide by σ: the rank-k reconstruction is
 *   A_k = Σ_{i<k} σᵢ uᵢ vᵢᵀ = Σ_{i<k} wᵢ vᵢᵀ
 * so tiny / zero singular values cannot blow up numerically.
 *
 * The result is returned as two factors L (m x r) and R (r x n) with
 * A ≈ L[:, :k] · R[:k, :] for any k ≤ r, plus the singular values S.
 */

/**
 * @param {Float64Array} A row-major m x n matrix
 * @param {number} m rows
 * @param {number} n cols
 * @param {(fraction:number)=>void} [onProgress]
 * @returns {{S: Float64Array, L: Float32Array, R: Float32Array, r: number, m: number, n: number}}
 */
export function thinSVD(A, m, n, onProgress = () => {}) {
  const transposed = m < n;
  let M = A, rows = m, cols = n;
  if (transposed) {
    M = new Float64Array(m * n);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) M[j * m + i] = A[i * n + j];
    rows = n; cols = m;
  }
  const r = cols; // rows >= cols

  // ---- 1. Gram matrix G = MᵀM (upper triangle, then mirror) ----
  const G = new Float64Array(r * r);
  for (let i = 0; i < rows; i++) {
    const off = i * r;
    for (let a = 0; a < r; a++) {
      const v = M[off + a];
      if (v === 0) continue;
      const g = a * r;
      for (let b = a; b < r; b++) G[g + b] += v * M[off + b];
    }
  }
  for (let a = 0; a < r; a++) for (let b = a + 1; b < r; b++) G[b * r + a] = G[a * r + b];
  onProgress(0.2);

  // ---- 2. Symmetric eigen-decomposition ----
  const { d, Z } = symmetricEigen(G, r, (f) => onProgress(0.2 + 0.6 * f));
  // Z rows are eigenvectors, d ascending. Reorder descending.
  const order = Array.from({ length: r }, (_, i) => r - 1 - i);

  const S = new Float64Array(r);
  const Vt = new Float64Array(r * r); // row t = v_t
  for (let t = 0; t < r; t++) {
    const src = order[t];
    S[t] = Math.sqrt(Math.max(d[src], 0));
    Vt.set(Z.subarray(src * r, src * r + r), t * r);
  }

  // ---- 3. W = M V  (rows x r), W[i,t] = Σ_a M[i,a] Vt[t,a] ----
  const W = new Float32Array(rows * r);
  for (let i = 0; i < rows; i++) {
    const off = i * r;
    for (let t = 0; t < r; t++) {
      const vo = t * r;
      let s = 0;
      for (let a = 0; a < r; a++) s += M[off + a] * Vt[vo + a];
      W[off + t] = s;
    }
  }
  onProgress(1);

  if (!transposed) {
    // A (m x n) = W (m x r) · Vt (r x n)
    return { S, L: W, R: Float32Array.from(Vt), r, m, n };
  }
  // Aᵀ = W Vᵀ  =>  A = V Wᵀ : L = V (m x r), R = Wᵀ (r x n)
  const L = new Float32Array(m * r);
  for (let t = 0; t < r; t++) for (let i = 0; i < m; i++) L[i * r + t] = Vt[t * r + i];
  const R = new Float32Array(r * n);
  for (let j = 0; j < n; j++) for (let t = 0; t < r; t++) R[t * n + j] = W[j * r + t];
  return { S, L, R, r, m, n };
}

/**
 * Rank-k reconstruction: out[i,j] = Σ_{t<k} L[i,t] R[t,j]
 */
export function reconstruct({ L, R, r, m, n }, k, out = new Float32Array(m * n)) {
  out.fill(0);
  const kk = Math.min(k, r);
  for (let i = 0; i < m; i++) {
    const lo = i * r, oo = i * n;
    for (let t = 0; t < kk; t++) {
      const a = L[lo + t];
      if (a === 0) continue;
      const ro = t * n;
      for (let j = 0; j < n; j++) out[oo + j] += a * R[ro + j];
    }
  }
  return out;
}

/**
 * Eigen-decomposition of a symmetric matrix (JAMA tred2 + tql2, adapted to
 * flat arrays). Returns eigenvalues d (ascending) and Z with eigenvectors as ROWS.
 */
function symmetricEigen(G, n, onProgress) {
  const V = Float64Array.from(G); // V[i*n+j]
  const d = new Float64Array(n);
  const e = new Float64Array(n);

  // ---------- tred2: Householder reduction to tridiagonal form ----------
  for (let j = 0; j < n; j++) d[j] = V[(n - 1) * n + j];
  for (let i = n - 1; i > 0; i--) {
    let scale = 0, h = 0;
    for (let k = 0; k < i; k++) scale += Math.abs(d[k]);
    if (scale === 0) {
      e[i] = d[i - 1];
      for (let j = 0; j < i; j++) {
        d[j] = V[(i - 1) * n + j];
        V[i * n + j] = 0;
        V[j * n + i] = 0;
      }
    } else {
      for (let k = 0; k < i; k++) { d[k] /= scale; h += d[k] * d[k]; }
      let f = d[i - 1];
      let g = Math.sqrt(h);
      if (f > 0) g = -g;
      e[i] = scale * g;
      h -= f * g;
      d[i - 1] = f - g;
      for (let j = 0; j < i; j++) e[j] = 0;
      for (let j = 0; j < i; j++) {
        f = d[j];
        V[j * n + i] = f;
        g = e[j] + V[j * n + j] * f;
        for (let k = j + 1; k <= i - 1; k++) {
          g += V[k * n + j] * d[k];
          e[k] += V[k * n + j] * f;
        }
        e[j] = g;
      }
      f = 0;
      for (let j = 0; j < i; j++) { e[j] /= h; f += e[j] * d[j]; }
      const hh = f / (h + h);
      for (let j = 0; j < i; j++) e[j] -= hh * d[j];
      for (let j = 0; j < i; j++) {
        f = d[j]; g = e[j];
        for (let k = j; k <= i - 1; k++) V[k * n + j] -= f * e[k] + g * d[k];
        d[j] = V[(i - 1) * n + j];
        V[i * n + j] = 0;
      }
    }
    d[i] = h;
    if ((i & 31) === 0) onProgress(0.3 * (1 - i / n));
  }
  // Accumulate transformations
  for (let i = 0; i < n - 1; i++) {
    V[(n - 1) * n + i] = V[i * n + i];
    V[i * n + i] = 1;
    const h = d[i + 1];
    if (h !== 0) {
      for (let k = 0; k <= i; k++) d[k] = V[k * n + i + 1] / h;
      for (let j = 0; j <= i; j++) {
        let g = 0;
        for (let k = 0; k <= i; k++) g += V[k * n + i + 1] * V[k * n + j];
        for (let k = 0; k <= i; k++) V[k * n + j] -= g * d[k];
      }
    }
    for (let k = 0; k <= i; k++) V[k * n + i + 1] = 0;
  }
  for (let j = 0; j < n; j++) { d[j] = V[(n - 1) * n + j]; V[(n - 1) * n + j] = 0; }
  V[(n - 1) * n + n - 1] = 1;
  e[0] = 0;
  onProgress(0.4);

  // Transpose so eigenvector columns become contiguous rows (much faster rotations).
  const Z = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Z[j * n + i] = V[i * n + j];

  // ---------- tql2: implicit QL on the tridiagonal matrix ----------
  for (let i = 1; i < n; i++) e[i - 1] = e[i];
  e[n - 1] = 0;
  let f = 0, tst1 = 0;
  const eps = 2 ** -52;
  for (let l = 0; l < n; l++) {
    tst1 = Math.max(tst1, Math.abs(d[l]) + Math.abs(e[l]));
    let m = l;
    while (m < n) { if (Math.abs(e[m]) <= eps * tst1) break; m++; }
    if (m === n) m = n - 1;
    if (m > l) {
      let iter = 0;
      do {
        iter++;
        let g = d[l];
        let p = (d[l + 1] - g) / (2 * e[l]);
        let r = Math.sqrt(p * p + 1);
        if (p < 0) r = -r;
        d[l] = e[l] / (p + r);
        d[l + 1] = e[l] * (p + r);
        const dl1 = d[l + 1];
        let h = g - d[l];
        for (let i = l + 2; i < n; i++) d[i] -= h;
        f += h;
        p = d[m];
        let c = 1, c2 = 1, c3 = 1, s = 0, s2 = 0;
        const el1 = e[l + 1];
        for (let i = m - 1; i >= l; i--) {
          c3 = c2; c2 = c; s2 = s;
          g = c * e[i];
          h = c * p;
          r = Math.sqrt(p * p + e[i] * e[i]);
          e[i + 1] = s * r;
          s = e[i] / r;
          c = p / r;
          p = c * d[i] - s * g;
          d[i + 1] = h + s * (c * g + s * d[i]);
          // Rotate eigenvector rows i and i+1
          const zi = i * n, zi1 = (i + 1) * n;
          for (let k = 0; k < n; k++) {
            const a = Z[zi1 + k], b = Z[zi + k];
            Z[zi1 + k] = s * b + c * a;
            Z[zi + k] = c * b - s * a;
          }
        }
        p = (-s * s2 * c3 * el1 * e[l]) / dl1;
        e[l] = s * p;
        d[l] = c * p;
      } while (Math.abs(e[l]) > eps * tst1 && iter < 60);
    }
    d[l] += f;
    e[l] = 0;
    if ((l & 15) === 0) onProgress(0.4 + 0.6 * (l / n));
  }

  // Sort ascending (selection sort on indices, swapping rows of Z)
  for (let i = 0; i < n - 1; i++) {
    let k = i, p = d[i];
    for (let j = i + 1; j < n; j++) if (d[j] < p) { k = j; p = d[j]; }
    if (k !== i) {
      d[k] = d[i]; d[i] = p;
      const zi = i * n, zk = k * n;
      for (let j = 0; j < n; j++) { const t = Z[zi + j]; Z[zi + j] = Z[zk + j]; Z[zk + j] = t; }
    }
  }
  onProgress(1);
  return { d, Z };
}
