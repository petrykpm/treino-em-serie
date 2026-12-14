import type { Exercise, Routine, Plan, Workout } from "@/lib/types";
type Entry = [
  id: string,
  name: string,
  muscle: string,
  equipment: string,
  secondary: string[],
  steps: string[],
];
const entries: Entry[] = [
  [
    "supino",
    "Supino reto com barra",
    "Peito",
    "Barra",
    ["Tríceps", "Ombros"],
    [
      "Deite no banco com os pés firmes no chão e retraia as escápulas.",
      "Desça a barra controlada até tocar de leve o peito.",
      "Empurre para cima sem tirar os ombros do banco.",
    ],
  ],
  [
    "inclinado",
    "Supino inclinado com halteres",
    "Peito",
    "Halteres",
    ["Ombros", "Tríceps"],
    [
      "Ajuste o banco entre 30° e 45° e comece com os halteres na altura do peito.",
      "Empurre os halteres para cima, aproximando-os no topo.",
      "Desça devagar até sentir o alongamento do peito.",
    ],
  ],
  [
    "crucifixo",
    "Crucifixo máquina",
    "Peito",
    "Máquina",
    [],
    [
      "Ajuste o banco para que as pegadas fiquem na altura do peito.",
      "Una os braços à frente com os cotovelos levemente flexionados.",
      "Volte devagar até sentir o peito alongar.",
    ],
  ],
  [
    "triceps",
    "Tríceps corda",
    "Tríceps",
    "Polia",
    [],
    [
      "Fique em frente à polia alta com os cotovelos junto ao corpo.",
      "Estenda os braços para baixo, abrindo a corda no final.",
      "Retorne devagar sem mover os cotovelos.",
    ],
  ],
  [
    "puxada",
    "Puxada frontal",
    "Costas",
    "Polia",
    ["Bíceps"],
    [
      "Segure a barra um pouco além da largura dos ombros.",
      "Puxe a barra até a altura do queixo, levando os cotovelos para baixo.",
      "Suba devagar, controlando o retorno.",
    ],
  ],
  [
    "curvada",
    "Remada curvada",
    "Costas",
    "Barra",
    ["Bíceps", "Trapézio"],
    [
      "Incline o tronco à frente com a coluna neutra e a barra à altura dos joelhos.",
      "Puxe a barra em direção ao abdômen.",
      "Desça controlando o movimento.",
    ],
  ],
  [
    "remada",
    "Remada baixa",
    "Costas",
    "Polia",
    ["Bíceps", "Trapézio"],
    [
      "Sente com o peito aberto e os joelhos levemente flexionados.",
      "Puxe o triângulo até o abdômen, juntando as escápulas.",
      "Estenda os braços devagar sem arredondar as costas.",
    ],
  ],
  [
    "rosca",
    "Rosca direta",
    "Bíceps",
    "Barra",
    ["Antebraço"],
    [
      "Segure a barra na largura dos ombros com os cotovelos junto ao corpo.",
      "Flexione os cotovelos até a barra subir à altura do peito.",
      "Desça devagar sem balançar o tronco.",
    ],
  ],
  [
    "martelo",
    "Rosca martelo",
    "Bíceps",
    "Halteres",
    ["Antebraço"],
    [
      "Segure os halteres com as palmas voltadas uma para a outra.",
      "Flexione um cotovelo de cada vez, sem girar os punhos.",
      "Desça devagar até estender o braço.",
    ],
  ],
  [
    "agachamento",
    "Agachamento livre",
    "Quadríceps",
    "Barra",
    ["Glúteos", "Posterior de coxa"],
    [
      "Apoie a barra no trapézio e afaste os pés na largura dos ombros.",
      "Desça sentando para trás até as coxas ficarem paralelas ao chão.",
      "Suba empurrando o chão, mantendo o tronco firme.",
    ],
  ],
  [
    "legpress",
    "Leg press 45",
    "Quadríceps",
    "Máquina",
    ["Glúteos"],
    [
      "Apoie os pés na plataforma na largura dos ombros.",
      "Desça até os joelhos formarem cerca de 90°, sem descolar o quadril.",
      "Empurre sem travar totalmente os joelhos.",
    ],
  ],
  [
    "extensora",
    "Cadeira extensora",
    "Quadríceps",
    "Máquina",
    [],
    [
      "Ajuste o encosto para que o joelho fique alinhado ao eixo da máquina.",
      "Estenda as pernas até quase travar os joelhos.",
      "Volte devagar controlando a descida.",
    ],
  ],
  [
    "flexora",
    "Mesa flexora",
    "Posterior de coxa",
    "Máquina",
    [],
    [
      "Deite e posicione o rolo logo acima dos calcanhares.",
      "Flexione os joelhos levando o rolo em direção ao glúteo.",
      "Estenda devagar sem soltar o peso.",
    ],
  ],
  [
    "stiff",
    "Stiff",
    "Posterior de coxa",
    "Barra",
    ["Glúteos", "Costas"],
    [
      "Em pé, com a barra à frente das coxas e joelhos levemente flexionados.",
      "Leve o quadril para trás, descendo a barra rente às pernas.",
      "Suba contraindo o glúteo, sem arredondar as costas.",
    ],
  ],
  [
    "pelvica",
    "Elevação pélvica",
    "Glúteos",
    "Barra",
    ["Posterior de coxa"],
    [
      "Apoie as costas no banco com a barra sobre o quadril.",
      "Suba o quadril até alinhar tronco e coxas.",
      "Contraia o glúteo no topo e desça com controle.",
    ],
  ],
  [
    "panturrilha",
    "Panturrilha em pé",
    "Panturrilha",
    "Máquina",
    [],
    [
      "Apoie a ponta dos pés na plataforma e os ombros sob as almofadas.",
      "Suba o máximo que conseguir, contraindo a panturrilha.",
      "Desça até alongar completamente.",
    ],
  ],
  [
    "desenvolvimento",
    "Desenvolvimento com halteres",
    "Ombros",
    "Halteres",
    ["Tríceps"],
    [
      "Sentado, comece com os halteres na altura das orelhas.",
      "Empurre para cima até quase estender os cotovelos.",
      "Desça devagar até o ponto de partida.",
    ],
  ],
  [
    "lateral",
    "Elevação lateral",
    "Ombros",
    "Halteres",
    ["Trapézio"],
    [
      "Em pé, segure os halteres ao lado do corpo com os cotovelos levemente flexionados.",
      "Eleve os braços até a altura dos ombros.",
      "Desça devagar, sem balançar o tronco.",
    ],
  ],
  [
    "infra",
    "Abdominal infra",
    "Abdômen",
    "Peso corporal",
    [],
    [
      "Deite com a lombar apoiada e as pernas estendidas para cima.",
      "Eleve o quadril do chão contraindo o abdômen.",
      "Desça devagar sem deixar a lombar arquear.",
    ],
  ],
  [
    "prancha",
    "Prancha",
    "Abdômen",
    "Peso corporal",
    [],
    [
      "Apoie os antebraços e as pontas dos pés no chão.",
      "Mantenha o corpo em linha reta, com abdômen e glúteos contraídos.",
      "Respire normalmente durante o tempo da série.",
    ],
  ],
  [
    "barra",
    "Barra fixa",
    "Costas",
    "Peso corporal",
    ["Bíceps", "Antebraço"],
    [
      "Segure a barra um pouco além dos ombros e fique pendurado.",
      "Puxe o corpo até o queixo passar da barra.",
      "Desça com controle até estender os braços.",
    ],
  ],
  [
    "paralela",
    "Mergulho nas paralelas",
    "Tríceps",
    "Peso corporal",
    ["Peito", "Ombros"],
    [
      "Apoie-se nas barras com os braços estendidos e o tronco levemente inclinado.",
      "Desça flexionando os cotovelos até cerca de 90°.",
      "Empurre de volta até estender os braços.",
    ],
  ],
  [
    "facepull",
    "Face pull",
    "Ombros",
    "Polia",
    ["Trapézio", "Costas"],
    [
      "Ajuste a polia na altura do rosto com a corda.",
      "Puxe a corda em direção ao rosto, abrindo os cotovelos.",
      "Volte devagar mantendo a tensão.",
    ],
  ],
  [
    "bulgaro",
    "Agachamento búlgaro",
    "Quadríceps",
    "Halteres",
    ["Glúteos"],
    [
      "Apoie o pé de trás num banco e segure um halter em cada mão.",
      "Desça flexionando o joelho da frente, com o tronco firme.",
      "Suba empurrando o chão com o pé da frente.",
    ],
  ],
  [
    "tricepsfrances",
    "Tríceps francês",
    "Tríceps",
    "Halteres",
    [],
    [
      "Segure um halter com as duas mãos acima da cabeça.",
      "Flexione os cotovelos descendo o halter atrás da cabeça.",
      "Estenda os braços sem abrir os cotovelos.",
    ],
  ],
];
export const mockExercises: Exercise[] = entries.map(
  ([id, name, primaryMuscle, equipment, secondaryMuscles, instructions]) => ({
    id,
    name,
    primaryMuscle,
    equipment,
    secondaryMuscles,
    instructions,
    trackingType:
      id === "prancha"
        ? "duration"
        : equipment === "Peso corporal"
          ? "bodyweight_reps"
          : "weight_reps",
    isCustom: false,
  }),
);
const routine = (
  id: string,
  name: string,
  focus: string,
  exercises: [string, number, number][],
): Routine => ({
  id,
  name,
  focus,
  exercises: exercises.map(([exerciseId, targetKg, count]) => ({
    exerciseId,
    sets: Array.from({ length: count }, () => ({
      type: "normal" as const,
      repsMin: 8,
      repsMax: 12,
      targetKg,
    })),
    restSeconds: 90,
  })),
});
export const mockRoutines: Routine[] = [
  routine("a", "Treino A", "Peito, ombros e tríceps", [
    ["supino", 60, 4],
    ["inclinado", 24, 3],
    ["crucifixo", 40, 3],
    ["desenvolvimento", 18, 3],
    ["lateral", 8, 3],
    ["triceps", 25, 3],
  ]),
  routine("b", "Treino B", "Costas e bíceps", [
    ["puxada", 50, 4],
    ["curvada", 40, 3],
    ["remada", 45, 3],
    ["rosca", 20, 3],
    ["martelo", 12, 3],
  ]),
  routine("c", "Treino C", "Pernas e abdômen", [
    ["agachamento", 70, 4],
    ["legpress", 160, 3],
    ["extensora", 45, 3],
    ["flexora", 35, 3],
    ["stiff", 50, 3],
    ["panturrilha", 40, 3],
    ["infra", 0, 3],
  ]),
];
export const mockPlan: Plan = {
  id: "abc",
  name: "Ficha ABC",
  mode: "rodizio",
  routines: ["a", "b", "c"],
};
export function makeMockHistory(now = Date.now()): Workout[] {
  return Array.from({ length: 12 }, (_, i) => {
    const r = mockRoutines[i % 3];
    if (!r) throw new Error("Ficha indisponível");
    const start = new Date(now);
    start.setDate(start.getDate() - (58 - i * 5));
    start.setHours(18, 15, 0, 0);
    return {
      id: `history-${i}`,
      name: r.name,
      startedAt: start.getTime(),
      endedAt: start.getTime() + (42 + (i % 4) * 3) * 60000,
      notes: "",
      exercises: r.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        restSeconds: e.restSeconds,
        notes: "",
        skipped: false,
        sets: e.sets.map((s, j) => ({
          type: s.type,
          kg: Math.max(0, s.targetKg - (3 - Math.floor(i / 3)) * 2.5),
          reps: 10 - (j % 3),
          done: true,
        })),
      })),
    };
  });
}
export const mockProfile = { name: "Petryk" };
