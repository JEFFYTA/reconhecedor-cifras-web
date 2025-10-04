import React, { useState, useEffect } from 'react';

function extrairCifrasPorSecao(musica) {
  const blocoRegex = /\[(.*?)\]/g;
  const linhas = musica.split('\n');
  let secoes = {};
  let secaoAtual = 'SEM SEÇÃO';

  const acordeRegex = /(?<![a-zA-Z0-9\/])([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:\([-#b\d+]+\))?(?:°)?(?:\/[A-G](#|b)?)?)(?![a-zA-Z0-9])/g;

  let buffer = [];

  for (let i = 0; i < linhas.length; i++) {
    let linha = linhas[i].trimStart();
    const matchSecao = linha.match(blocoRegex);
    if (matchSecao) {
      if (buffer.length > 0) {
        if (!secoes[secaoAtual]) secoes[secaoAtual] = [];
        secoes[secaoAtual].push(...alinharCifras(buffer));
        buffer = [];
      }
      secaoAtual = matchSecao[0].replace(/[\[\]]/g, '').toUpperCase();
      continue;
    }

    linha = linha.replace(/([a-zA-Z0-9)])(?=[A-G](#|b)?)/g, '$1 ');
    const acordes = [...linha.matchAll(acordeRegex)].map(match => ({
      acorde: match[1],
      index: match.index
    }));
    if (acordes.length > 0) buffer.push({ linhaOriginal: linha, acordes });
  }

  if (buffer.length > 0) {
    if (!secoes[secaoAtual]) secoes[secaoAtual] = [];
    secoes[secaoAtual].push(...alinharCifras(buffer));
  }

  return secoes;
}

function alinharCifras(linhas) {
  const espacamento = 4;
  const maxAcordes = Math.max(...linhas.map(l => l.acordes.length));
  const matriz = Array.from({ length: linhas.length }, () => Array(maxAcordes).fill(''));

  linhas.forEach((linha, i) => {
    linha.acordes.forEach((acorde, j) => {
      matriz[i][j] = acorde.acorde;
    });
  });

  const resultado = matriz.map(l => ' ' + l.map(c => c.padEnd(espacamento, ' ')).join('').trimEnd());
  return resultado;
}

function transporAcorde(acorde, semitons) {
  const notas = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return acorde.replace(/([A-G](#|b)?)([^\s\/)]+)?/g, (_, nota, alteracao, sufixo = '') => {
    let index = notas.indexOf(nota);
    if (index === -1) return acorde;
    let novaNota = notas[(index + semitons + 12) % 12];
    return novaNota + sufixo;
  });
}

export default function ReconhecedorDeCifras() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState({});
  const [transposeValue, setTransposeValue] = useState(0);

  useEffect(() => {
    const resultado = extrairCifrasPorSecao(input);
    setOutput(resultado);
  }, [input]);

  const transpor = (valor) => {
    const resultado = extrairCifrasPorSecao(input);
    const transposto = Object.fromEntries(
      Object.entries(resultado).map(([secao, linhas]) => [
        secao,
        linhas.map(linha => linha.replace(/([A-G](#|b)?(?:m7M|m7|m6|m9|m11|m13|m|maj7|maj|min|dim|aug|sus[24]?|add\d?|M7|7M|7)?\d*(?:\([-#b\d+]+\))?(?:°)?(?:\/[A-G](#|b)?)?)/g, match => transporAcorde(match, valor)))
      ])
    );
    setOutput(transposto);
    setTransposeValue(valor);
  };

  const salvarComoTxt = (texto, nome = 'cifras.txt') => {
    const blob = new Blob([texto], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: '1rem', fontFamily: 'monospace' }}>
      <h1>🎶 Reconhecedor de Cifras</h1>
      <textarea
        placeholder="Cole aqui a música com cifras e letras..."
        rows={10}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        style={{ width: '100%' }}
      />

      {Object.keys(output).length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <button onClick={() => transpor(transposeValue + 1)}>🔼 Transpor +1</button>
            <button onClick={() => transpor(transposeValue - 1)}>🔽 Transpor -1</button>
            <button onClick={() => salvarComoTxt(Object.entries(output).map(([secao, linhas]) => `--- ${secao} ---\n${linhas.join('\n')}`).join('\n\n'))}>
              💾 Salvar Tudo
            </button>
          </div>

          {Object.entries(output).map(([secao, linhas], idx) => (
            <div key={idx} style={{ marginTop: '1.5rem' }}>
              <h3>{secao}</h3>
              <textarea
                value={linhas.map(l => l.trimEnd()).join('\n')}
                rows={linhas.length + 1}
                onChange={(e) => {
                  const novoTexto = e.target.value.split('\n');
                  setOutput((prev) => ({ ...prev, [secao]: novoTexto }));
                }}
                style={{ width: '100%' }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
