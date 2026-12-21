/* Thrillion question bank: OCR A-level Religious Studies (H573).
   Each entry: [paper, closed, prompt, tiers, wrong answers]
   - paper: P (philosophy of religion), E (religion and ethics), D (developments in Christian thought)
   - closed: 1 when the list of answers is short and complete (no hidden rare answers exist)
   - tiers: six strings, most common answers first. Answers are separated by ";" and
     alternative spellings or names of one answer by "/" (write "//" for a real slash).
   - wrong answers: "Name/alias:short reason" separated by ";" */
var THR_BANK = [

/* ---------------------------------------------------------------- philosophy of religion */
["P", 0, "Name a thinker who argued for a design (teleological) argument", [
  "William Paley/Paley",
  "Thomas Aquinas/Aquinas/Fifth Way",
  "F. R. Tennant/Tennant/Frederick Tennant;Richard Swinburne/Swinburne",
  "Isaac Newton/Newton;Michael Behe/Behe;Robin Collins;John Polkinghorne/Polkinghorne",
  "Cicero/Marcus Tullius Cicero;Cleanthes;John Ray;Robert Boyle/Boyle",
  "Bernard Nieuwentyt/Nieuwentyt;Henry More;Xenophon;Balbus;William Dembski/Dembski"],
  "David Hume/Hume:Hume attacked the design argument rather than defending it;Charles Darwin/Darwin:Darwin's theory is usually read as a challenge to it;Richard Dawkins/Dawkins:Dawkins is one of its fiercest critics;Philo:Philo is the sceptic in Hume's Dialogues;Immanuel Kant/Kant:Kant respected it but denied that it proves God"],

["P", 0, "Name a critic of the design argument", [
  "David Hume/Hume",
  "Charles Darwin/Darwin;Richard Dawkins/Dawkins",
  "John Stuart Mill/Mill/J. S. Mill;Immanuel Kant/Kant",
  "Bertrand Russell/Russell;Epicurus;Daniel Dennett/Dennett",
  "Philo;Elliott Sober/Sober;Stephen Law",
  "Lucretius;Kenneth Miller"],
  "William Paley/Paley:Paley defended it with his watchmaker;Thomas Aquinas/Aquinas:Aquinas defended it in his Fifth Way;F. R. Tennant/Tennant:Tennant defended it;Richard Swinburne/Swinburne:Swinburne defended a version of it"],

["P", 0, "Name a thinker who defended a cosmological argument", [
  "Thomas Aquinas/Aquinas/Five Ways",
  "William Lane Craig/Craig/Kalam",
  "Gottfried Leibniz/Leibniz;Aristotle;Frederick Copleston/Copleston",
  "Samuel Clarke;Richard Swinburne/Swinburne;Al-Ghazali/Ghazali/Al Ghazali;Al-Kindi/Kindi",
  "Plato;Avicenna/Ibn Sina;Moses Maimonides/Maimonides",
  "Saadia Gaon/Saadia;John Philoponus/Philoponus;Bonaventure"],
  "David Hume/Hume:Hume criticised it;Bertrand Russell/Russell:Russell argued against it in his 1948 debate with Copleston;Immanuel Kant/Kant:Kant criticised it;J. L. Mackie/Mackie:Mackie criticised it"],

["P", 0, "Name a thinker who defended an ontological argument", [
  "Anselm/Saint Anselm/Anselm of Canterbury",
  "René Descartes/Descartes",
  "Alvin Plantinga/Plantinga;Norman Malcolm/Malcolm",
  "Gottfried Leibniz/Leibniz;Charles Hartshorne/Hartshorne;Kurt Gödel/Godel/Goedel",
  "Baruch Spinoza/Spinoza;Georg Hegel/Hegel",
  "Duns Scotus/John Duns Scotus/Scotus;Robert Maydole/Maydole"],
  "Gaunilo:Gaunilo is the critic with the perfect island;Immanuel Kant/Kant:Kant attacked it. Existence is not a predicate;Thomas Aquinas/Aquinas:Aquinas rejected the ontological argument"],

["P", 0, "Name a critic of the ontological argument", [
  "Immanuel Kant/Kant",
  "Gaunilo/Gaunilo of Marmoutiers",
  "Thomas Aquinas/Aquinas;David Hume/Hume;Bertrand Russell/Russell",
  "J. L. Mackie/Mackie;Johannes Caterus/Caterus",
  "Pierre Gassendi/Gassendi;Gottlob Frege/Frege",
  "Graham Oppy/Oppy"],
  "Anselm:Anselm put the argument forward;René Descartes/Descartes:Descartes defended it;Alvin Plantinga/Plantinga:Plantinga defended a modal version;Norman Malcolm/Malcolm:Malcolm defended it"],

["P", 0, "Name one of Aquinas’ Five Ways", [
  "First cause/Uncaused cause/Uncaused causer/Causation/Argument from causation/Cause/Second Way",
  "Unmoved mover/Prime mover/First mover/Motion/Argument from motion/Change/First Way",
  "Contingency/Argument from contingency/Necessity/Necessary being/Third Way",
  "Design/Governance/Teleological/Argument from design/Fifth Way/Order",
  "Degree/Degrees/Gradation/Argument from degree/Argument from gradation/Fourth Way",
  "Prima via;Ex motu;Ex causa;Ex contingentia;Ex gradu;Ex gubernatione"],
  "Ontological argument/Ontological:That one is Anselm's, not one of the Five Ways;Kalam:The kalam version comes from Islamic philosophers and Craig"],

["P", 0, "Name an analogy or thought experiment from the design argument debate", [
  "Watch/Watchmaker/Paley's watch/Watch on a heath",
  "Blind watchmaker;Eye/The eye/Human eye",
  "Ship/Shipbuilder/Hume's ship/Stupid mechanic;Fine tuning/Fine-tuning/Goldilocks/Goldilocks zone",
  "Card shuffling machine/Card-shuffling machine/Card machine;Infinite monkeys/Monkeys/Typing monkeys;Firing squad",
  "Epicurean hypothesis/Epicurean;Climbing Mount Improbable/Mount Improbable;Weasel program/Methinks it is like a weasel/Weasel;Spider/Infinite spider;Newton's thumb/Thumb",
  "Vegetating library/Library;Articulate voice/Voice from the clouds;Junkyard tornado/Boeing 747/Tornado in a junkyard;Ichneumon wasp/Ichneumon;Puddle/Sentient puddle"],
  "Perfect island/Island:That's Gaunilo's reply to the ontological argument;Invisible gardener/Gardener:That parable is from the falsification debate;Cave:That's Plato's allegory of the cave"],

["P", 1, "Name a character in Hume’s Dialogues Concerning Natural Religion", [
  "Philo", "Cleanthes", "Demea", "Pamphilus", "Hermippus", ""],
  "David Hume/Hume:Hume wrote the Dialogues. Name one of the people in them;Socrates:Socrates speaks in Plato's dialogues, not Hume's"],

["P", 0, "Name a type of religious experience", [
  "Conversion;Vision/Visions",
  "Mystical experience/Mysticism",
  "Numinous experience/Numinous;Corporate religious experience/Corporate experience/Corporate;Hearing voices/Voices",
  "Prayer experience/Prayer;Near-death experience/NDE/Near death experience;Dreams/Dream",
  "Toronto Blessing;Speaking in tongues/Glossolalia;Stigmata",
  "Corporeal vision;Imaginative vision;Intellectual vision"]],

["P", 0, "Name a thinker or mystic linked to religious experience", [
  "William James",
  "Rudolf Otto/Otto",
  "Teresa of Ávila/Teresa of Avila/Saint Teresa;Richard Swinburne/Swinburne;Paul/Saint Paul/Saul of Tarsus",
  "Caroline Franks Davis/Franks Davis;Friedrich Schleiermacher/Schleiermacher;Sigmund Freud/Freud",
  "Ludwig Feuerbach/Feuerbach;Walter Stace/Stace;Michael Persinger/Persinger;Bertrand Russell/Russell",
  "Julian of Norwich;John of the Cross/Saint John of the Cross;Wayne Proudfoot/Proudfoot"]],

["P", 1, "Name one of William James’ four marks of mystical experience", [
  "Ineffability/Ineffable", "Noetic quality/Noetic", "Transiency/Transient/Transience", "Passivity/Passive", "", ""],
  "Numinous:That's Otto's word, not one of James' four marks;Mysterium tremendum/Tremendum:That's Otto's phrase;Conversion:Conversion is a kind of experience, not one of the marks"],

["P", 0, "Name a term from the religious experience debate", [
  "Numinous;Conversion",
  "Mysterium tremendum et fascinans/Mysterium tremendum/Tremendum;Principle of credulity/Credulity",
  "Principle of testimony/Testimony;Ineffability/Ineffable;Noetic quality/Noetic",
  "Cumulative argument/Cumulative case;Corporate experience/Corporate;Wholly other",
  "Feeling of absolute dependence/Absolute dependence;God helmet/Temporal lobe;Toronto Blessing;Passivity",
  "Creature feeling/Creature-feeling;Infused contemplation;Fascinans;Transiency"]],

["P", 0, "Name a thinker who offered a theodicy or defence", [
  "Augustine/Saint Augustine/Augustine of Hippo",
  "Irenaeus;John Hick/Hick",
  "Richard Swinburne/Swinburne;Alvin Plantinga/Plantinga",
  "Gottfried Leibniz/Leibniz;John Polkinghorne/Polkinghorne",
  "David Ray Griffin/Griffin;Alfred North Whitehead/Whitehead;Marilyn McCord Adams/Marilyn Adams",
  "Eleonore Stump/Stump;Peter Vardy/Vardy"],
  "J. L. Mackie/Mackie:Mackie set out the problem rather than solving it;Epicurus:Epicurus is credited with posing the problem;William Rowe/Rowe:Rowe pressed the evidential problem against God"],

["P", 0, "Name a thinker who raised the problem of evil", [
  "Epicurus;David Hume/Hume",
  "J. L. Mackie/Mackie",
  "William Rowe/Rowe;Fyodor Dostoevsky/Dostoevsky/Ivan Karamazov",
  "Paul Draper/Draper;Elie Wiesel/Wiesel",
  "John Stuart Mill/Mill;Charles Darwin/Darwin;D. Z. Phillips/Phillips",
  "Pierre Bayle/Bayle;Lactantius"],
  "Augustine:Augustine answered the problem with a theodicy;Irenaeus:Irenaeus is the source of a theodicy;John Hick/Hick:Hick developed the soul-making theodicy"],

["P", 0, "Name a key term from the problem of evil", [
  "Natural evil;Moral evil",
  "Free will defence/Free will defense/Free will;Inconsistent triad",
  "Logical problem/Logical problem of evil;Evidential problem/Evidential problem of evil;Theodicy;Soul-making/Soul making",
  "Privation/Privatio boni/Privation of good;Epistemic distance;Vale of soul-making",
  "Felix culpa/O happy fault;Gratuitous evil;Rowe's fawn/Fawn;Process theodicy",
  "Principle of plenitude/Plenitude;Second-order goods;Counterfactual hypothesis;Aesthetic principle"]],

["P", 0, "Name an attribute of God", [
  "Omnipotence/Omnipotent/All-powerful;Omniscience/Omniscient/All-knowing;Omnibenevolence/Omnibenevolent/All-loving",
  "Eternity/Eternal/Timeless;Omnipresence/Omnipresent",
  "Immutability/Immutable/Unchanging;Transcendence/Transcendent;Immanence/Immanent;Everlasting/Sempiternal",
  "Divine simplicity/Simplicity/Simple;Impassibility/Impassible;Necessary existence/Necessary being",
  "Aseity;Incorporeality/Incorporeal;Perfection/Perfect;Holiness/Holy",
  "Ineffability/Ineffable;Impeccability/Impeccable"]],

["P", 0, "Name a thinker on God’s eternity, knowledge or freedom", [
  "Boethius",
  "Richard Swinburne/Swinburne",
  "Anselm/Saint Anselm",
  "Thomas Aquinas/Aquinas;Augustine/Saint Augustine;Nicholas Wolterstorff/Wolterstorff",
  "Eleonore Stump/Stump;Norman Kretzmann/Kretzmann;Paul Helm/Helm;Luis de Molina/Molina/Molinism",
  "William of Ockham/Ockham;Nelson Pike/Pike"]],

["P", 0, "Name a theory or approach in religious language", [
  "Analogy/Analogical language;Via negativa/Apophatic way/Apophatic",
  "Verification principle/Verificationism/Logical positivism;Falsification principle/Falsification",
  "Symbol/Symbolic language;Language games;Via positiva/Cataphatic way/Cataphatic",
  "Myth/Mythological language;Bliks/Blik;Eschatological verification;Analogy of attribution;Analogy of proportion",
  "Non-cognitivism/Non-cognitive language;Univocal language/Univocal;Equivocal language/Equivocal;Demythologisation/Demythologization",
  "Analogy of proper proportionality;Qualified models;Disclosure situations;Weak verification;Strong verification"]],

["P", 0, "Name a scholar of religious language", [
  "Thomas Aquinas/Aquinas;Ludwig Wittgenstein/Wittgenstein",
  "A. J. Ayer/Ayer/Alfred Ayer;Antony Flew/Flew",
  "Paul Tillich/Tillich;R. M. Hare/Hare;Basil Mitchell/Mitchell;John Hick/Hick",
  "Pseudo-Dionysius/Dionysius the Areopagite/Dionysius;Moses Maimonides/Maimonides;Rudolf Bultmann/Bultmann;Karl Popper/Popper",
  "Ian Ramsey/Ramsey;Richard Braithwaite/Braithwaite;D. Z. Phillips/Phillips;Gregory of Nyssa",
  "John Randall Jr/John Randall/Randall;Moritz Schlick/Schlick;Rudolf Carnap/Carnap"]],

["P", 0, "Name a parable or example from the religious language debate", [
  "Invisible gardener/Gardener/Parable of the gardener",
  "Partisan and the stranger/Partisan/Stranger;Blik/Bliks/Paranoid student/Lunatic student",
  "Celestial city/Road to the celestial city",
  "Toys in the cupboard/Toys;Death by a thousand qualifications",
  "Beetle in a box/Beetle;Duck-rabbit/Duck rabbit",
  "The penny drops/Penny drops;Gods (John Wisdom)/John Wisdom"],
  "Watchmaker/Watch:That's Paley's design argument;Perfect island:That's Gaunilo's reply to Anselm"],

["P", 0, "Name a logical positivist or member of the Vienna Circle", [
  "A. J. Ayer/Ayer/Alfred Ayer",
  "Moritz Schlick/Schlick;Rudolf Carnap/Carnap",
  "Otto Neurath/Neurath",
  "Herbert Feigl/Feigl;Hans Hahn;Friedrich Waismann/Waismann",
  "Philipp Frank;Gustav Bergmann/Bergmann;Victor Kraft",
  "Hans Reichenbach/Reichenbach;Olga Hahn-Neurath"],
  "Ludwig Wittgenstein/Wittgenstein:He influenced the Circle but never joined it;Antony Flew/Flew:Flew proposed falsification, not verification;Karl Popper/Popper:Popper criticised the Circle's verificationism"],

["P", 0, "Name a key idea of Wittgenstein", [
  "Language games/Language game",
  "Forms of life/Form of life;Meaning is use",
  "Family resemblance;Picture theory;Philosophical Investigations",
  "Tractatus/Tractatus Logico-Philosophicus;Private language argument/Private language;Beetle in a box",
  "Whereof one cannot speak/Whereof one cannot speak thereof one must be silent;Seeing-as/Duck-rabbit;Rule-following/Rule following",
  "Throwing away the ladder/Ladder;Wittgensteinian fideism/Fideism;Hinge propositions/On Certainty"]],

["P", 0, "Name a thinker on soul, mind and body", [
  "Plato;Aristotle;René Descartes/Descartes",
  "Richard Dawkins/Dawkins",
  "Gilbert Ryle/Ryle;Richard Swinburne/Swinburne",
  "Thomas Aquinas/Aquinas;John Hick/Hick;Daniel Dennett/Dennett",
  "Patricia Churchland/Paul Churchland/Churchland;Thomas Nagel/Nagel;David Chalmers/Chalmers",
  "Peter van Inwagen/Van Inwagen;Gottfried Leibniz/Leibniz;Nicolas Malebranche/Malebranche"]],

["P", 0, "Name a key term from the mind and body debate", [
  "Dualism;Materialism/Physicalism",
  "Substance dualism;Soul",
  "Category error/Category mistake;Ghost in the machine;Monism;Property dualism",
  "Identity theory/Mind-brain identity theory;Behaviourism/Behaviorism/Logical behaviourism;Hard problem/Hard problem of consciousness;Qualia;Consciousness",
  "Functionalism;Eliminative materialism/Eliminativism;Interactionism;Epiphenomenalism;Soul one;Soul two",
  "Occasionalism;Parallelism/Psycho-physical parallelism;Pineal gland;Supervenience;Hylomorphism;Bundle theory"]],

["P", 0, "Name something in Plato’s allegory of the cave", [
  "Shadows/Shadow;Prisoners/Prisoner;Cave",
  "Fire;Sun;Chains/Chain",
  "Cave wall/Wall;Puppeteers/Puppeteer;Freed prisoner/Escaped prisoner/Philosopher",
  "Low wall/Parapet;Objects/Statues/Puppets/Artefacts/Artifacts",
  "Echoes/Echo;Reflections/Reflections in water;Steep ascent/Rough ascent/Ascent;Road/Raised track",
  "Moon and stars/Stars/Moon;Return to the cave/Return;Republic Book VII/Book 7"]],

["P", 0, "Name a key term from Plato or Aristotle", [
  "Theory of Forms/Forms;Allegory of the cave/The cave",
  "Four causes;Prime Mover/Unmoved Mover",
  "Form of the Good;Final cause;Efficient cause;Material cause;Formal cause",
  "Telos;Anamnesis;Demiurge;Potentiality;Actuality;Eudaimonia",
  "Tripartite soul;Analogy of the sun/Simile of the sun;Philosopher kings",
  "Analogy of the divided line/Divided line;Ship of state;Chariot allegory"]],

["P", 1, "Name one of Aristotle’s four causes", [
  "Final cause/Final/Telos", "Efficient cause/Efficient", "Material cause/Material", "Formal cause/Formal", "", "Causa finalis;Causa efficiens"],
  "Prime Mover/Unmoved mover:The Prime Mover is a being, not one of the four causes;First cause:That's Aquinas' Second Way"],

["P", 1, "Name a part of the soul in Plato’s theory", [
  "Reason/Rational", "Appetite/Appetites/Desire", "Spirit/Spirited", "Charioteer;White horse;Black horse", "Logistikon;Thumos/Thymos", "Epithumetikon/Epithymetikon"],
  "Body:Plato divided the soul itself into three parts"],

["P", 0, "Name a book by a philosopher of religion", [
  "Proslogion;Summa Theologica/Summa Theologiae/Summa",
  "Natural Theology;Dialogues Concerning Natural Religion/Dialogues;The God Delusion/God Delusion",
  "Critique of Pure Reason;Meditations/Meditations on First Philosophy;The Republic/Republic;The Varieties of Religious Experience/Varieties of Religious Experience",
  "The Idea of the Holy/Idea of the Holy;Evil and the God of Love;The Existence of God;The Blind Watchmaker;Language, Truth and Logic/Language Truth and Logic;The Consolation of Philosophy/Consolation of Philosophy",
  "Phaedo;The Miracle of Theism;Philosophical Investigations;An Enquiry Concerning Human Understanding/Enquiry Concerning Human Understanding;Tractatus Logico-Philosophicus/Tractatus;Metaphysics",
  "Monologion;Summa Contra Gentiles;Théodicée/Theodicee;The Nature of Necessity;God, Freedom and Evil;Timaeus"],
  "Bible:The Bible is scripture rather than a work of philosophy"],

["P", 0, "Name a religious experience described in the Bible", [
  "Burning bush/Moses and the burning bush;Road to Damascus/Damascus/Paul's conversion",
  "Pentecost;Transfiguration",
  "Jacob's ladder/Jacob's dream;Isaiah's vision/Call of Isaiah;Baptism of Jesus",
  "Call of Samuel/Samuel's call;Still small voice/Elijah at Horeb;Ezekiel's vision/Ezekiel",
  "Jacob wrestling with God/Jacob wrestles/Jacob at Peniel;Peter's vision/Peter's sheet;Mount Sinai/Moses on Sinai",
  "Valley of dry bones/Dry bones;John on Patmos/Revelation;Daniel's visions"]],

/* ---------------------------------------------------------------- religion and ethics */
["E", 0, "Name a normative or meta-ethical theory", [
  "Utilitarianism;Kantian ethics/Kant's ethics/Deontology;Natural law/Natural moral law",
  "Situation ethics;Virtue ethics",
  "Divine command theory/Divine command;Emotivism;Intuitionism;Ethical naturalism/Naturalism;Consequentialism",
  "Act utilitarianism;Rule utilitarianism;Preference utilitarianism;Proportionalism;Moral relativism/Relativism",
  "Prescriptivism;Error theory;Social contract theory/Contractarianism;Ethical egoism;Ethics of care/Care ethics",
  "Quasi-realism;Moral particularism/Particularism;Casuistry;Contractualism"]],

["E", 0, "Name a key term from Aquinas’ Natural Law", [
  "Primary precepts;Secondary precepts",
  "Telos;Synderesis",
  "Eternal law;Divine law;Human law;Doctrine of double effect/Double effect",
  "Real goods;Apparent goods;Interior acts/Interior act;Exterior acts/Exterior act;Preservation of life/Preserve life;Reproduction/Reproduce",
  "Ratio/Right reason/Recta ratio;Cardinal virtues;Educate the young/Education;Live in an ordered society/Ordered society;Worship God",
  "Lex aeterna;Theological virtues;Prudence"]],

["E", 1, "Name one of Aquinas’ primary precepts", [
  "Preserve life/Preservation of life/Self-preservation/Protect life",
  "Reproduce/Reproduction/Procreation/Procreate",
  "Worship God/Worship/Know God",
  "Educate the young/Education/Educate/Educate children",
  "Live in an ordered society/Ordered society/Live in society/Society",
  "Do good and avoid evil/Do good, avoid evil/Do good avoid evil"],
  "Synderesis:Synderesis is the instinct to do good, not one of the precepts;Eternal law:That's one of Aquinas' four kinds of law"],

["E", 0, "Name a key term or principle from Fletcher’s Situation Ethics", [
  "Agape",
  "Pragmatism;Relativism;Positivism;Personalism",
  "Legalism;Antinomianism;Four working principles;Six fundamental principles",
  "Love only is always good;Love is the only norm;Conscience is a verb",
  "Love and justice are the same;Love wills the neighbour's good/Love wills the neighbor's good;Love decides there and then",
  "Justice is love distributed;Love justifies its means;Middle way"]],

["E", 1, "Name one of Fletcher’s four working principles", [
  "Pragmatism", "Personalism", "Relativism", "Positivism", "", ""],
  "Agape:Agape is the ruling principle, not one of the four working principles;Legalism:Legalism is one of the approaches Fletcher rejected"],

["E", 0, "Name a key term from Kant’s ethics", [
  "Categorical imperative",
  "Hypothetical imperative;Good will;Duty",
  "Universal law/Universalisability/Universalizability;Formula of humanity/Ends in themselves/Means to an end;Kingdom of ends;Maxim",
  "Summum bonum/Highest good;Autonomy;Postulates/Postulates of practical reason;Practical reason",
  "Heteronomy;Holy will;Noumenal world/Noumenal;Phenomenal world/Phenomenal",
  "Groundwork of the Metaphysics of Morals/Groundwork;Perfect duties;Imperfect duties"]],

["E", 1, "Name a formulation of Kant’s categorical imperative", [
  "Universal law/Formula of universal law/Universalisability/Universalizability",
  "Humanity/Formula of humanity/Ends in themselves/Ends not means/Treat people as ends",
  "Kingdom of ends/Formula of the kingdom of ends",
  "Autonomy/Formula of autonomy",
  "Law of nature/Formula of the law of nature",
  ""],
  "Hypothetical imperative:Hypothetical imperatives are the opposite of the categorical one;Good will:The good will is what Kant praises, not a formulation"],

["E", 0, "Name a key term from utilitarianism", [
  "Greatest happiness principle/Greatest good for the greatest number",
  "Hedonic calculus/Felicific calculus",
  "Act utilitarianism;Rule utilitarianism;Higher pleasures;Lower pleasures;Principle of utility",
  "Preference utilitarianism;Harm principle;Intensity;Duration;Certainty;Extent",
  "Propinquity/Remoteness;Fecundity;Purity;Strong rule utilitarianism;Weak rule utilitarianism",
  "Panopticon;Pushpin and poetry/Push-pin;Negative utilitarianism"]],

["E", 1, "Name one of the seven factors in Bentham’s hedonic calculus", [
  "Intensity;Duration", "Certainty/Certainty or uncertainty;Extent", "Purity", "Fecundity", "Propinquity/Remoteness/Propinquity or remoteness/Nearness", ""],
  "Pleasure:Pleasure is what the calculus measures, not one of its factors;Happiness:Happiness is the goal, not one of the seven factors"],

["E", 0, "Name a utilitarian thinker", [
  "Jeremy Bentham/Bentham;John Stuart Mill/Mill/J. S. Mill",
  "Peter Singer/Singer",
  "R. M. Hare/Hare;Henry Sidgwick/Sidgwick",
  "J. J. C. Smart/Smart;William Godwin/Godwin",
  "Francis Hutcheson/Hutcheson;William Paley/Paley;Richard Brandt/Brandt",
  "John Harsanyi/Harsanyi;Joseph Priestley/Priestley;Cesare Beccaria/Beccaria"],
  "Immanuel Kant/Kant:Kant was a deontologist, not a utilitarian;Thomas Aquinas/Aquinas:Aquinas developed natural law"],

["E", 0, "Name a scholar in meta-ethics", [
  "G. E. Moore/Moore;A. J. Ayer/Ayer",
  "David Hume/Hume",
  "F. H. Bradley/Bradley;C. L. Stevenson/Stevenson;H. A. Prichard/Prichard;W. D. Ross/Ross",
  "J. L. Mackie/Mackie;R. M. Hare/Hare",
  "Philippa Foot/Foot;Simon Blackburn/Blackburn;Elizabeth Anscombe/Anscombe",
  "Mary Midgley/Midgley;Allan Gibbard/Gibbard;Peter Railton/Railton"]],

["E", 0, "Name a key term from meta-ethics", [
  "Naturalism/Ethical naturalism;Emotivism;Intuitionism",
  "Naturalistic fallacy;Is-ought gap/Is-ought problem/Hume's law/Hume's guillotine",
  "Open question argument;Cognitivism;Non-cognitivism;Boo-hurrah theory/Boo hurrah/Hurrah-boo",
  "Moral realism/Realism;Prescriptivism;Relativism;Absolutism",
  "Error theory;Anti-realism/Moral anti-realism;Verification principle",
  "Supervenience;Argument from queerness/Queerness argument;Quasi-realism"]],

["E", 0, "Name a thinker on conscience", [
  "Sigmund Freud/Freud;Thomas Aquinas/Aquinas",
  "Joseph Butler/Butler;John Henry Newman/Newman",
  "Erich Fromm/Fromm;Jean Piaget/Piaget;Augustine/Saint Augustine",
  "Lawrence Kohlberg/Kohlberg;Paul/Saint Paul",
  "Jerome/Saint Jerome;Joseph Fletcher/Fletcher;Immanuel Kant/Kant",
  "Jean-Jacques Rousseau/Rousseau;Adam Smith"]],

["E", 0, "Name a key term from Aquinas or Freud on conscience", [
  "Synderesis;Superego/Super-ego",
  "Conscientia;Id;Ego",
  "Ratio/Reason;Guilt;Vincible ignorance;Invincible ignorance",
  "Oedipus complex;Apparent goods;Real goods",
  "Ego-ideal/Ego ideal;Practical reason;Unconscious",
  "Introjection;Libido;Habitus"]],

["E", 0, "Name a type of euthanasia or a key term in the debate", [
  "Voluntary euthanasia/Voluntary;Active euthanasia/Active",
  "Passive euthanasia/Passive;Involuntary euthanasia/Involuntary;Non-voluntary euthanasia/Non-voluntary/Nonvoluntary",
  "Sanctity of life;Quality of life;Assisted suicide/Assisted dying/Physician-assisted suicide",
  "Autonomy;Slippery slope;Doctrine of double effect/Double effect",
  "Persistent vegetative state/PVS;Ordinary and extraordinary means/Ordinary means;Palliative care",
  "Dignitas;Hippocratic Oath;Liverpool Care Pathway"]],

["E", 0, "Name a real euthanasia or assisted dying case", [
  "Diane Pretty/Pretty",
  "Tony Nicklinson/Nicklinson;Tony Bland",
  "Debbie Purdy/Purdy;Terri Schiavo/Schiavo",
  "Noel Conway;Daniel James/Dan James",
  "Annie Lindsell/Lindsell;Karen Ann Quinlan/Quinlan;Nancy Crick",
  "Kay Gilderdale/Lynn Gilderdale/Gilderdale;Paul Lamb"]],

["E", 0, "Name a scholar who wrote on euthanasia or medical ethics", [
  "Peter Singer/Singer",
  "Joseph Fletcher/Fletcher;James Rachels/Rachels",
  "John Finnis/Finnis;Helga Kuhse/Kuhse;Mary Warnock/Warnock",
  "Jonathan Glover/Glover;John Harris;Ronald Dworkin/Dworkin",
  "Germain Grisez/Grisez;Robert George;Lord Falconer/Charles Falconer",
  "Jacqueline Laing/Laing;John Keown/Keown;Margaret Somerville/Somerville"]],

["E", 0, "Name a key term from business ethics", [
  "Corporate social responsibility/CSR;Whistleblowing/Whistle-blowing",
  "Globalisation/Globalization;Good ethics is good business;Stakeholders/Stakeholder",
  "Shareholders/Shareholder;Profit;Exploitation;Consumerism",
  "Fair trade/Fairtrade;Sweatshops/Sweatshop;Ethical investment",
  "Triple bottom line;Greenwashing;Public Interest Disclosure Act",
  "Shareholder primacy/Friedman doctrine;Corporate governance;Externalities"]],

["E", 0, "Name a real business ethics scandal or case", [
  "Enron",
  "Volkswagen/VW/Dieselgate;Rana Plaza",
  "BP/Deepwater Horizon;Bhopal/Union Carbide;Nike",
  "Ford Pinto/Pinto;Primark;Lehman Brothers/Lehman",
  "Cambridge Analytica;Boeing 737 MAX/Boeing;Theranos;WorldCom",
  "Grenfell Tower/Grenfell;Foxconn;Purdue Pharma/OxyContin"]],

["E", 0, "Name a term from sexual ethics", [
  "Premarital sex/Pre-marital sex;Adultery;Homosexuality",
  "Contraception;Marriage;Humanae Vitae",
  "Extramarital sex;Natural law;Celibacy",
  "Same-sex marriage/Gay marriage;Procreation/Procreative;Unitive/Unitive purpose",
  "Casti Connubii;Persona Humana;Amoris Laetitia",
  "Issues in Human Sexuality;Lambeth Resolution 1.10/Lambeth 1998;Theology of the Body"]],

["E", 0, "Name a key ethics text", [
  "Groundwork/Groundwork of the Metaphysics of Morals;Utilitarianism",
  "Situation Ethics;Summa Theologica/Summa Theologiae;Nicomachean Ethics",
  "Principia Ethica;An Introduction to the Principles of Morals and Legislation/Principles of Morals and Legislation;On Liberty",
  "Critique of Practical Reason;Language, Truth and Logic/Language Truth and Logic;Practical Ethics",
  "Humanae Vitae;Ethics: Inventing Right and Wrong/Inventing Right and Wrong;The Methods of Ethics/Methods of Ethics",
  "The Right and the Good;Fifteen Sermons;After Virtue"]],

/* ---------------------------------------------------------------- developments in Christian thought */
["D", 0, "Name a key term from Augustine on human nature", [
  "Original sin;The Fall/Fall",
  "Concupiscence",
  "Grace;Cupiditas;Caritas;Confessions",
  "Pear tree/Stealing the pears/Pears;Predestination;Pelagius/Pelagianism;City of God/Two cities",
  "Massa damnata;Election;Divided will/Will",
  "Libido dominandi;Earthly city;Heavenly city"]],

["D", 0, "Name something from the Genesis 3 story of the Fall", [
  "Adam;Eve;Serpent/Snake",
  "Garden of Eden/Eden;Tree of knowledge/Tree of the knowledge of good and evil;Forbidden fruit/Fruit/Apple",
  "Cherubim/Flaming sword;Tree of life",
  "Fig leaves/Fig leaf;Expulsion;Curse",
  "Enmity/Crush your head/Protoevangelium;Pain in childbirth/Toil;Dust",
  "Cool of the day;Garments of skin;East of Eden"]],

["D", 0, "Name a key term from Christian views of death and the afterlife", [
  "Heaven;Hell",
  "Purgatory;Resurrection;Judgement/Judgment/Day of Judgement",
  "Parousia/Second Coming;Beatific vision;Predestination",
  "Particular judgement/Particular judgment;General judgement/Last judgement/Last judgment;Election;Universalism",
  "Limited election;Unlimited election;Double predestination;Eschatology;Sheep and goats/Parable of the sheep and goats",
  "Realised eschatology/Realized eschatology;Annihilationism;Limbo;Benedictus Deus;Apocatastasis"]],

["D", 0, "Name a scholar on life after death", [
  "Plato;Paul/Saint Paul",
  "John Hick/Hick",
  "Richard Dawkins/Dawkins;Thomas Aquinas/Aquinas",
  "Augustine/Saint Augustine;Origen;Jürgen Moltmann/Moltmann",
  "Karl Barth/Barth;Rudolf Bultmann/Bultmann;Pope Benedict XII/Benedict XII",
  "Irenaeus;Gregory of Nyssa;Peter van Inwagen/Van Inwagen"]],

["D", 0, "Name a thinker on natural or revealed knowledge of God", [
  "Thomas Aquinas/Aquinas;John Calvin/Calvin",
  "Karl Barth/Barth;Paul/Saint Paul",
  "Emil Brunner/Brunner;Alvin Plantinga/Plantinga",
  "Anselm;Augustine",
  "Blaise Pascal/Pascal;Søren Kierkegaard/Soren Kierkegaard/Kierkegaard",
  "Thomas Reid/Reid;Nicholas Wolterstorff/Wolterstorff"]],

["D", 0, "Name a key term about knowledge of God", [
  "Natural theology;Revealed theology/Revelation",
  "Sensus divinitatis;Faith;Grace",
  "General revelation;Special revelation;Imago Dei/Image of God",
  "Propositional revelation;Non-propositional revelation;Properly basic belief/Properly basic",
  "Duplex cognitio Domini/Duplex cognitio;Book of nature/Two books;The Fall/Fall",
  "Point of contact;Natural light/Lumen naturale;Reformed epistemology"]],

["D", 0, "Name a title or idea about the person of Jesus", [
  "Son of God;Messiah/Christ",
  "Incarnation;Teacher of wisdom/Teacher/Rabbi;Liberator",
  "Logos/Word;Son of Man;Saviour/Savior;Fully God and fully human",
  "Hypostatic union;Christology from above;Christology from below;Kenosis",
  "Council of Chalcedon/Chalcedon;Homoousios;Zealot/Zealots",
  "Arianism/Arius;Docetism;Nestorianism;Apollinarianism;Adoptionism"]],

["D", 0, "Name a parable or teaching of Jesus", [
  "Good Samaritan/Parable of the Good Samaritan;Prodigal Son/Lost Son",
  "Sheep and goats/Sheep and the goats;Sermon on the Mount;Love your enemies/Love thy enemy",
  "Golden Rule;Turn the other cheek;Greatest commandment/Love your neighbour/Love thy neighbour",
  "Lost sheep;Parable of the talents/Talents;Beatitudes;Parable of the sower/Sower",
  "Rich young ruler/Rich young man;Workers in the vineyard/Labourers in the vineyard;Mustard seed",
  "Unforgiving servant/Unmerciful servant;Rich man and Lazarus/Lazarus;Pharisee and the tax collector"]],

["D", 0, "Name a source of Christian moral authority", [
  "Bible/Scripture;Church",
  "Reason;Conscience;Tradition",
  "Love/Agape;Holy Spirit;Magisterium;Natural law",
  "Pope/Papal encyclicals/Encyclicals;Ten Commandments/Decalogue;Sermon on the Mount;Teaching of Jesus/Jesus' teaching",
  "Sola scriptura;Catechism;Golden Rule",
  "Wesleyan quadrilateral/Quadrilateral;Church councils/Councils;Experience"]],

["D", 0, "Name a key idea from Bonhoeffer", [
  "Cheap grace;Costly grace",
  "Discipleship;The Cost of Discipleship",
  "Religionless Christianity;Confessing Church;Plot against Hitler/Hitler plot",
  "Finkenwalde;Letters and Papers from Prison;Solidarity",
  "Church for others;Ethics as action;Ethics",
  "Who stands fast;Arcane discipline;World come of age"]],

["D", 0, "Name a thinker on religious pluralism", [
  "John Hick/Hick",
  "Karl Rahner/Rahner",
  "Karl Barth/Barth;Hendrik Kraemer/Kraemer",
  "Gavin D’Costa/D’Costa/DCosta/D'Costa;Alan Race;Paul Knitter/Knitter",
  "Raimon Panikkar/Panikkar;Lesslie Newbigin/Newbigin;Wilfred Cantwell Smith/Cantwell Smith",
  "Jacques Dupuis/Dupuis;Mark Heim/S. Mark Heim"]],

["D", 0, "Name a term from the religious pluralism debate", [
  "Exclusivism;Inclusivism;Pluralism",
  "Anonymous Christians/Anonymous Christian",
  "Extra ecclesiam nulla salus;Copernican revolution;Particularism",
  "The Real/The Real an sich;Restrictivism;Dominus Iesus",
  "Nostra Aetate;Redemptoris Missio;Universal access",
  "Mutual fulfilment;Plurality of salvations"]],

["D", 0, "Name a term from religious pluralism and society", [
  "Interfaith dialogue/Inter-faith dialogue;Multiculturalism",
  "Scriptural reasoning;Mission/Evangelism",
  "Conversion;Secularism;Proselytism/Proselytising",
  "Redemptoris Missio;Generous Love;Sharing the Gospel of Salvation",
  "Dialogue of life;Dialogue of action;Dialogue of theological exchange;Dialogue of religious experience",
  "Dialogue and Proclamation;Common good;Hospitality"]],

["D", 0, "Name a thinker on gender, theology or society", [
  "Mary Daly/Daly;Rosemary Radford Ruether/Ruether",
  "Simone de Beauvoir/De Beauvoir/Beauvoir",
  "Pope John Paul II/John Paul II/Mulieris Dignitatem;Phyllis Trible/Trible",
  "Elisabeth Schüssler Fiorenza/Schussler Fiorenza/Fiorenza;Daphne Hampson/Hampson;Sallie McFague/McFague",
  "Elizabeth Johnson;Delores Williams;Julian of Norwich;Letty Russell",
  "Ivone Gebara/Gebara;Mercy Amba Oduyoye/Oduyoye/Mercy Oduyoye"]],

["D", 0, "Name a key term from gender and theology", [
  "Patriarchy;Feminist theology/Feminism",
  "Sophia/Wisdom;Androcentrism/Androcentric;God-talk",
  "Womanchurch/Women-Church;Imago Dei;Complementarity",
  "Unholy trinity;Exodus community;Kyriarchy",
  "Beyond God the Father;Sexism and God-Talk;Gyn//Ecology/Gyn Ecology",
  "Hermeneutic of suspicion;Christolatry;Mulieris Dignitatem"]],

["D", 0, "Name a woman who shaped theology or ethics", [
  "Mary Daly/Daly;Rosemary Radford Ruether/Ruether",
  "Simone de Beauvoir/Beauvoir;Teresa of Ávila/Teresa of Avila;Julian of Norwich",
  "Elizabeth Anscombe/Anscombe;Philippa Foot/Foot;Mary Midgley/Midgley",
  "Iris Murdoch/Murdoch;Simone Weil;Hildegard of Bingen/Hildegard;Elisabeth Schüssler Fiorenza/Schussler Fiorenza",
  "Caroline Franks Davis/Franks Davis;Marilyn McCord Adams;Eleonore Stump/Stump;Daphne Hampson/Hampson;Sallie McFague/McFague",
  "Phyllis Trible/Trible;Helga Kuhse/Kuhse;Judith Jarvis Thomson;Martha Nussbaum/Nussbaum;Linda Zagzebski/Zagzebski"]],

["D", 0, "Name a key term or thinker from liberation theology", [
  "Preferential option for the poor",
  "Gustavo Gutiérrez/Gutierrez;Karl Marx/Marx",
  "Orthopraxis/Orthopraxy;Óscar Romero/Oscar Romero/Romero;Leonardo Boff;Structural sin",
  "Base communities/Base ecclesial communities;Jon Sobrino/Sobrino;Alienation;Exploitation",
  "Juan Luis Segundo/Segundo;Hermeneutic circle;Conscientisation/Conscientization;Paulo Freire/Freire",
  "Camilo Torres/Torres;Clodovis Boff;Hélder Câmara/Helder Camara"]],

["D", 0, "Name a key term from Marx", [
  "Alienation;Exploitation",
  "Opium of the people/Opium of the masses/Opium;Class struggle/Class conflict;Proletariat",
  "Bourgeoisie;Communism;Capitalism",
  "Base and superstructure/Superstructure;Historical materialism;False consciousness;Praxis",
  "Dialectical materialism;Means of production;Commodity fetishism;The Communist Manifesto/Communist Manifesto",
  "Das Kapital/Capital;Theses on Feuerbach;Surplus value;Lumpenproletariat"]],

["D", 0, "Name a critic of religion", [
  "Sigmund Freud/Freud;Richard Dawkins/Dawkins",
  "Karl Marx/Marx;Friedrich Nietzsche/Nietzsche",
  "Christopher Hitchens/Hitchens;Bertrand Russell/Russell;Ludwig Feuerbach/Feuerbach",
  "Sam Harris;Daniel Dennett/Dennett;David Hume/Hume",
  "A. C. Grayling/Grayling;Auguste Comte/Comte;Epicurus",
  "Baron d'Holbach/Holbach/D'Holbach;Lucretius;Michel Onfray/Onfray"]],

["D", 0, "Name a key term from Freud on religion", [
  "Wish fulfilment/Wish fulfillment;Illusion",
  "Oedipus complex;Superego;Primal horde",
  "Id;Ego;Neurosis/Universal obsessional neurosis",
  "The Future of an Illusion/Future of an Illusion;Totem and Taboo;Father figure",
  "Moses and Monotheism;Oceanic feeling;Civilisation and Its Discontents/Civilization and Its Discontents",
  "Totemism;Primal crime/Parricide;Ego ideal/Ego-ideal"]],

["D", 0, "Name a key term from the challenge of secularism", [
  "Secularisation/Secularization;Secularism",
  "Humanism;New Atheism;Wish fulfilment/Wish fulfillment",
  "Faith schools;The God Delusion/God Delusion;Memes/Meme",
  "Disenchantment;Privatisation of religion/Privatization of religion;Separation of church and state",
  "Secular humanism;Laïcité/Laicite;Postmodernism",
  "Secularisation thesis;Sacred canopy;Believing without belonging"]],

["D", 0, "Name a book or document in Christian thought", [
  "Confessions;The Cost of Discipleship/Cost of Discipleship",
  "City of God;Letters and Papers from Prison",
  "A Theology of Liberation/Theology of Liberation;Beyond God the Father;Sexism and God-Talk",
  "Ethics;God and the Universe of Faiths;The Communist Manifesto/Communist Manifesto",
  "Mulieris Dignitatem;Nostra Aetate;Dominus Iesus;The Future of an Illusion/Future of an Illusion",
  "Life Together;Redemptoris Missio;Familiaris Consortio"]],

["D", 0, "Name a Church document or papal encyclical", [
  "Humanae Vitae;Nostra Aetate",
  "Mulieris Dignitatem;Dominus Iesus;Evangelium Vitae",
  "Redemptoris Missio;Familiaris Consortio;Casti Connubii;Laudato Si/Laudato Si'",
  "Rerum Novarum;Gaudium et Spes;Lumen Gentium;Amoris Laetitia",
  "Veritatis Splendor;Pacem in Terris;Persona Humana;Caritas in Veritate",
  "Inter Insigniores;Ordinatio Sacerdotalis;Ad Gentes;Benedictus Deus"]],

["D", 0, "Name a 20th-century Christian theologian", [
  "Dietrich Bonhoeffer/Bonhoeffer;Karl Barth/Barth",
  "Paul Tillich/Tillich;John Hick/Hick",
  "Rudolf Bultmann/Bultmann;Karl Rahner/Rahner;Reinhold Niebuhr/Niebuhr",
  "Jürgen Moltmann/Moltmann;Gustavo Gutiérrez/Gutierrez;Rosemary Radford Ruether/Ruether",
  "Hans Küng/Kung/Kueng;Emil Brunner/Brunner;Wolfhart Pannenberg/Pannenberg",
  "Edward Schillebeeckx/Schillebeeckx;Stanley Hauerwas/Hauerwas;Hans Urs von Balthasar/Von Balthasar/Balthasar"],
  "Augustine:Augustine lived in the 4th and 5th centuries;Thomas Aquinas/Aquinas:Aquinas was 13th century;Martin Luther/Luther:Luther was 16th century"],

["D", 0, "Name a Christian thinker from before 1500", [
  "Augustine/Saint Augustine;Thomas Aquinas/Aquinas",
  "Anselm;Irenaeus;Boethius",
  "Origen;Tertullian;Pseudo-Dionysius/Dionysius",
  "William of Ockham/Ockham;Duns Scotus/Scotus;Peter Abelard/Abelard;Julian of Norwich",
  "Athanasius;Gregory of Nyssa;Bonaventure;John Chrysostom/Chrysostom",
  "John Scotus Eriugena/Eriugena;Hildegard of Bingen/Hildegard;Meister Eckhart/Eckhart;Thomas à Kempis/Thomas a Kempis"],
  "Plato:Plato lived before Christianity;Aristotle:Aristotle lived before Christianity;René Descartes/Descartes:Descartes was 17th century;Martin Luther/Luther:Luther's work came after 1500"],

["D", 0, "Name a Christian mystic", [
  "Teresa of Ávila/Teresa of Avila/Saint Teresa",
  "Julian of Norwich;John of the Cross/Saint John of the Cross",
  "Hildegard of Bingen/Hildegard;Meister Eckhart/Eckhart;Francis of Assisi",
  "Catherine of Siena;Margery Kempe/Kempe;Bernard of Clairvaux",
  "Thomas Merton/Merton;Simone Weil;Pseudo-Dionysius/Dionysius",
  "Hadewijch;Mechthild of Magdeburg/Mechthild;Richard Rolle/Rolle"],
  "Rumi:Rumi was a Sufi Muslim mystic, not a Christian one"],

/* ---------------------------------------------------------------- added in version 3. New questions go at the end:
   the daily schedule up to day 22 deals from the first 77. */
["P", 0, "Name an objection to the cosmological argument", [
  "What caused God?/Who caused God/Who made God/What made God/Who created God;Infinite regress is possible/Infinite regress/Infinite chain/Infinite series/Regress",
  "Fallacy of composition/Composition/Composition fallacy",
  "Brute fact/The universe is just there/Just there/Universe is a brute fact/No explanation needed;Universe could be necessary/The universe itself is necessary/Universe is eternal/Eternal universe",
  "Causation can't be observed/Constant conjunction/Habit/Habit of mind/Custom/We never see causation;No being is necessary/Necessary being is meaningless/Necessary being/Necessary existence is meaningless",
  "Quantum events/Quantum physics/Quantum mechanics/Quantum theory;First cause need not be God/Not the God of theism/Not the Christian God/Not a personal God/Could be many gods",
  "Quantifier shift fallacy/Quantifier shift/Birthday fallacy;Occam's razor/Ockham's razor/Simplicity;Oscillating universe/Cyclic universe/Big Crunch"]],

["P", 0, "Name an objection to the ontological argument", [
  "Existence is not a predicate/Not a predicate/Predicate/Not a real predicate/Existence isn't a predicate;Perfect island/Lost island/Gaunilo's island/Island/Greatest island",
  "Defining God into existence/Define into existence/Can't define God into existence/Definition/Bare definition",
  "Hundred thalers/100 thalers/Thalers/Coins/Hundred coins;Existence can't be proved a priori/A priori can't prove existence/A priori/Existence needs evidence",
  "God's existence isn't self-evident/Not self-evident/Self-evident/We don't know God's essence/God's essence is unknown;Rejecting the triangle/Triangle/Reject the triangle/Reject subject and predicate",
  "Greatest possible evil being/Evil God/Greatest evil/Devil/Perfect devil;Idea of God is incoherent/Incoherent/Incoherence/Attributes conflict",
  "Existence is a second-order predicate/Second-order predicate/Second order;Gasking's parody/Gasking/Creator who doesn't exist;Reverse modal argument/Possible that God doesn't exist"]],

["P", 0, "Name a challenge to religious experience as evidence for God", [
  "Hallucination/Hallucinations/Hallucinating;Drugs or alcohol/Drugs/Alcohol/Drug use;Mental illness/Mental health/Psychosis/Schizophrenia",
  "Wish fulfilment/Wishful thinking/Freud;It can't be verified/Verification/Unverifiable/Not verifiable/Can't be tested",
  "Conflicting claims/Contradictory experiences/Conflicting religions/Different religions/Contradictions between religions;Epilepsy/Temporal lobe epilepsy/Temporal lobe",
  "Mass hysteria/Crowd psychology/Group pressure/Peer pressure;Subjectivity/Subjective/Private/It's private/Personal",
  "God helmet/Persinger/Magnetic fields;Neurotheology/Brain scans/Brain activity;Lying/Lies/Fraud/Dishonesty",
  "Cultural conditioning/Upbringing/Culture/Cultural expectations;Description-related challenges/Description related;Subject-related challenges/Subject related;Object-related challenges/Object related"]],

["P", 0, "Name an argument for the existence of God", [
  "Ontological argument/Ontological;Cosmological argument/Cosmological/First cause/First cause argument;Design argument/Teleological argument/Teleological/Design/Watchmaker",
  "Moral argument/Morality;Argument from religious experience/Religious experience",
  "Kalam argument/Kalam/Kalam cosmological argument;Pascal's Wager/Wager/Pascal;Argument from miracles/Miracles/Miracle",
  "Fine-tuning argument/Fine tuning;Anthropic principle/Anthropic argument/Anthropic;Argument from degree/Degree/Fourth Way/Degrees of perfection",
  "Aesthetic argument/Beauty/Argument from beauty/Aesthetic;Argument from consciousness/Consciousness;Argument from contingency/Contingency/Third Way;Cumulative argument/Cumulative case/Cumulative",
  "Argument from desire/Desire;Argument from reason/Reason;Common consent/Consensus gentium/Argument from common consent;Modal ontological argument/Modal argument/Modal"]],

["P", 0, "Name a philosopher of ancient Greece or Rome", [
  "Plato;Aristotle;Socrates",
  "Pythagoras;Epicurus",
  "Heraclitus;Parmenides;Cicero;Seneca",
  "Zeno/Zeno of Citium/Zeno of Elea;Marcus Aurelius;Thales/Thales of Miletus;Democritus",
  "Diogenes/Diogenes the Cynic/Diogenes of Sinope;Plotinus;Epictetus;Protagoras;Lucretius",
  "Anaximander;Empedocles;Anaxagoras;Hypatia;Xenophanes;Gorgias"]],

["P", 0, "Name one of Plato’s dialogues", [
  "Republic/The Republic",
  "Symposium/The Symposium;Apology/The Apology/Apology of Socrates",
  "Phaedo;Meno;Phaedrus",
  "Timaeus;Euthyphro;Crito",
  "Gorgias;Laws/The Laws;Parmenides;Protagoras",
  "Theaetetus;Sophist/The Sophist;Philebus;Cratylus;Ion;Critias;Statesman/The Statesman"],
  "Nicomachean Ethics:Aristotle wrote that;Metaphysics:Aristotle wrote that;Politics:Aristotle wrote that;Poetics:Aristotle wrote that;Physics:Aristotle wrote that;De Anima:Aristotle wrote that;Memorabilia:Xenophon wrote that, not Plato"],

["P", 0, "Name a work by Aristotle", [
  "Nicomachean Ethics/Ethics",
  "Metaphysics/The Metaphysics;Politics/The Politics",
  "Poetics/The Poetics;Physics/The Physics",
  "On the Soul/De Anima;Rhetoric/The Rhetoric/Art of Rhetoric",
  "Categories/The Categories;Eudemian Ethics;Topics;Organon/The Organon",
  "Prior Analytics;Posterior Analytics;On Interpretation/De Interpretatione;On the Heavens/De Caelo;History of Animals;Parts of Animals"],
  "Republic/The Republic:Plato wrote that;Phaedo:Plato wrote that;Timaeus:Plato wrote that;Symposium:Plato wrote that;Laws:Plato wrote that;Meno:Plato wrote that"],

["P", 0, "Name an image or thought experiment about mind, body or soul", [
  "Ghost in the machine/Ghost;Prisoner in the body/Prison/Body as a prison",
  "Replica/Hick's replica/John Smith/Replica theory;Evil demon/Evil genius/Demon/Malicious demon",
  "Bat/What it is like to be a bat/Being a bat;University and its colleges/University/Colleges/Oxford colleges/Visitor to Oxford;Axe/Aristotle's axe",
  "Zombies/Philosophical zombies/Zombie/Philosophical zombie;Mary's room/Mary/Black and white room/Mary the scientist;Wax/Wax and stamp/Stamp in wax/Seal in wax;Charioteer/Chariot/Chariot and horses",
  "Chinese room;Team spirit/Cricket/Cricket match/Cricket and team spirit;Brain in a vat;Sailor in a ship/Pilot in a ship/Pilot",
  "Prince and the cobbler/Prince and cobbler;Steam whistle/Whistle/Steam engine;Two clocks/Clocks;Ship of Theseus;Teletransporter/Teleporter;Slave boy/Meno's slave boy"]],

["E", 1, "Name a cardinal or theological virtue", [
  "Faith;Love/Charity/Caritas/Agape",
  "Hope;Justice",
  "Courage/Fortitude/Bravery",
  "Temperance/Self-control/Moderation;Prudence/Practical wisdom/Wisdom"],
  "Humility:Humility is a Christian virtue, but not one of the seven;Patience:Patience isn't one of the seven;Honesty:Honesty isn't one of the seven;Kindness:Kindness isn't one of the seven;Chastity:Chastity isn't one of the seven;Diligence:Diligence isn't one of the seven"],

["E", 1, "Name one of Freud’s psychosexual stages", [
  "Oral/Oral stage",
  "Anal/Anal stage",
  "Phallic/Phallic stage",
  "Latency/Latent/Latency stage/Latency period/Latent stage;Genital/Genital stage"],
  "Oedipal:The Oedipus complex happens during a stage, but isn't one itself;Oedipus complex:That happens during a stage, but isn't one itself;Superego:That's a part of the mind, not a stage;Ego:That's a part of the mind, not a stage;Id:That's a part of the mind, not a stage"],

["E", 0, "Name an objection to utilitarianism", [
  "Consequences can't be predicted/Unpredictable consequences/Consequences/Hard to predict consequences/Can't predict the future;Tyranny of the majority/Ignores minorities/Minorities/Majority/Minority rights",
  "Happiness can't be measured/Can't measure happiness/Measuring pleasure/Incommensurability/Pleasure can't be measured;Swine ethic/Doctrine worthy of swine/Swine/Pig philosophy/Pigs",
  "It justifies evil acts/Allows evil/Justifies cruelty/Ends justify the means/Allows torture;Punishing the innocent/Scapegoat/Scapegoating/Framing an innocent man/Injustice/Unjust",
  "Too demanding/Demandingness/Demanding;Naturalistic fallacy/Is-ought gap/Is-ought problem;Experience machine/Nozick/Pleasure machine;Ignores special relationships/Family/Ignores family/Special relationships/Partiality",
  "Jim and the Indians/Jim/Integrity/Bernard Williams;Ignores motives/Motives/Motive/Intention/Ignores intentions;Separateness of persons/Rawls;Higher pleasures are elitist/Elitism/Elitist",
  "Utility monster;George the chemist/George;Rule worship;Repugnant conclusion/Parfit"]],

["E", 0, "Name an objection to Kant’s ethics", [
  "Conflicting duties/Clashing duties/Duties clash/Conflict of duties/Duties conflict;Ignores consequences/Consequences/Consequences matter",
  "Murderer at the door/Axe murderer/Inquiring murderer/Lying to a murderer/Murderer;Too rigid/Inflexible/Rigid/Absolutist/No exceptions",
  "Ignores emotion/Emotions/Cold/Lack of compassion/Unfeeling/Ignores feelings",
  "It still needs God/Depends on God/God/Postulates/Highest good;Any maxim can be made to fit/Maxims can be tailored/Vague maxims/Maxims/Trivial maxims;Ignores character/Virtue/Character/Virtue ethics",
  "Empty formalism/Empty/Hegel/Too abstract/Abstract;One thought too many/Bernard Williams/Williams;Animals are left out/Animals/Non-rational beings/Ignores animals",
  "Free will is assumed/No free will/Determinism/Freedom is an illusion;Law without a law-giver/No law-giver/Anscombe;Prima facie duties fit better/Prima facie duties/Ross"]],

["E", 0, "Name an example or image used by Kant", [
  "Axe murderer/Murderer at the door/Inquiring murderer/Murderer;Lying promise/False promise/Borrowing money/Promise",
  "Suicide;Shopkeeper/Honest shopkeeper/Grocer",
  "Helping others/Beneficence/Charity/Refusing to help;Neglected talents/Wasting talents/Talents/Rusting talents",
  "Jewel/Shining jewel;Starry heavens/Stars/Starry sky/Starry heavens above;Hundred thalers/Thalers/100 thalers/Coins",
  "Unsympathetic philanthropist/Philanthropist/Man without sympathy;Gallows/Gallows man;Triangle",
  "Crooked timber;Last murderer/Desert island/Island;Dove/Light dove;Copernicus/Copernican revolution"]],

["E", 0, "Name an objection to natural law", [
  "Too rigid/Inflexible/Rigid/Legalistic/Absolutist/Ignores the situation;Depends on God/Requires belief in God/God/Belief in God/Religious",
  "Unfair to gay people/Homosexuality/Homophobic/Gay people;Naturalistic fallacy/Is-ought gap/Is-ought problem;Ignores consequences/Consequences",
  "Cultures differ/Cultural relativism/Relativism/Culture/Cultural differences;Nature has no purpose/No purpose/Evolution/Darwin/No telos",
  "Reason is corrupted by sin/Fallen reason/Barth/The Fall/Sin/Too optimistic about reason;Precepts can clash/Conflicting precepts/Clashing precepts/Conflicting duties",
  "No fixed human nature/Kai Nielsen/Nielsen/Existentialism/Sartre;Sex isn't only for reproduction/Reproduction/Sex/Contraception",
  "Proportionalism/Hoose/Bernard Hoose;Physicalism/Too focused on bodies/Biology;Double effect is an excuse/Double effect/Doctrine of double effect"]],

["E", 0, "Name an objection to situation ethics", [
  "Too subjective/Subjective/Subjectivity;Love is too vague/Vague/Love is vague/What is love",
  "Consequences can't be predicted/Unpredictable consequences/Consequences/Can't predict the future;It could justify anything/Justifies anything/Justifies evil/Ends justify the means/Adultery",
  "Ignores the Bible/Bible/Goes against the Bible/Biblical commands/Ten Commandments;People are selfish/Selfishness/Human nature/Original sin",
  "Extreme cases/Rare cases/Hard cases make bad law/Unrealistic examples;We need rules/Rules/Law is needed/Rules protect us/No rules",
  "It's just utilitarianism/Utilitarianism/Utilitarian/Collapses into utilitarianism;Asks too much of us/Too demanding/Demanding/Agape is too demanding",
  "Condemned by the Pope/Pius XII/Pope Pius XII/Pope;William Barclay/Barclay;John Robinson/Robinson/Bishop Robinson/John A. T. Robinson"]],

["E", 0, "Name a law, report or document used in applied ethics", [
  "Suicide Act/Suicide Act 1961/1961 Suicide Act;Humanae Vitae",
  "Equality Act/Equality Act 2010/2010 Equality Act;Marriage Act/Marriage (Same Sex Couples) Act/Same Sex Marriage Act/Same-sex Marriage Act 2013;Bible/The Bible",
  "Sexual Offences Act/Sexual Offences Act 1967/1967 Sexual Offences Act;Evangelium Vitae;Wolfenden Report/Wolfenden",
  "Public Interest Disclosure Act/PIDA/Whistleblowing Act;Modern Slavery Act/Modern Slavery Act 2015;Civil Partnership Act/Civil Partnerships Act;Hippocratic Oath",
  "Bribery Act/Bribery Act 2010;Mental Capacity Act/Mental Capacity Act 2005;Persona Humana;Laudato Si;Companies Act/Companies Act 2006",
  "Corporate Manslaughter Act/Corporate Manslaughter and Corporate Homicide Act;Declaration on Euthanasia/Iura et Bona/Jura et Bona;Living in Love and Faith;Samaritanus Bonus;Rerum Novarum"]],

["E", 0, "Name a thinker used in business ethics", [
  "Milton Friedman/Friedman;Immanuel Kant/Kant",
  "Adam Smith/Smith;John Stuart Mill/Mill/J. S. Mill;Jeremy Bentham/Bentham",
  "Karl Marx/Marx;Peter Singer/Singer",
  "Robert Solomon/Solomon;R. Edward Freeman/Freeman/Edward Freeman/Ed Freeman;Anita Roddick/Roddick",
  "Naomi Klein/Klein;Norman Bowie/Bowie;John Elkington/Elkington;Thomas Aquinas/Aquinas",
  "Elaine Sternberg/Sternberg;Archie Carroll/Carroll;Andrew Crane/Crane/Crane and Matten/Dirk Matten/Matten;Thomas Donaldson/Donaldson"]],

["E", 0, "Name a thinker used in sexual ethics", [
  "Thomas Aquinas/Aquinas;Augustine/St Augustine",
  "Paul/St Paul/Saint Paul;Immanuel Kant/Kant;John Stuart Mill/Mill/J. S. Mill",
  "Joseph Fletcher/Fletcher;Pope John Paul II/John Paul II;Pope Paul VI/Paul VI;Jeremy Bentham/Bentham",
  "Sigmund Freud/Freud;Peter Singer/Singer;Michel Foucault/Foucault;Pope Francis/Francis",
  "Margaret Farley/Farley;Gareth Moore/Moore;Jack Dominian/Dominian;Simone de Beauvoir/De Beauvoir/Beauvoir",
  "Rowan Williams/Williams;Adrian Thatcher/Thatcher;Roger Scruton/Scruton;Thomas Nagel/Nagel;Elizabeth Anscombe/Anscombe"]],

["D", 0, "Name an event in the life of Jesus", [
  "Birth/Nativity/Birth in Bethlehem;Crucifixion/Death/Death on the cross;Resurrection",
  "Last Supper;Baptism/Baptism in the Jordan",
  "Temptation in the wilderness/Temptation/Temptations/Wilderness;Palm Sunday/Entry into Jerusalem/Triumphal entry;Ascension",
  "Transfiguration;Cleansing of the Temple/Cleansing the Temple/Turning the tables/Overturning the tables;Betrayal by Judas/Betrayal/Judas' kiss;Sermon on the Mount",
  "Agony in Gethsemane/Gethsemane/Garden of Gethsemane;Trial before Pilate/Trial/Pilate;Calling of the disciples/Call of the disciples/Calling the disciples;Washing the disciples' feet/Foot washing/Washing feet",
  "Flight to Egypt/Escape to Egypt/Egypt;Presentation in the Temple/Presentation;Boy Jesus in the Temple/Lost in the Temple/Found in the Temple;Peter's confession/Caesarea Philippi;Road to Emmaus/Emmaus;Annunciation"]],

["D", 0, "Name a miracle of Jesus", [
  "Water into wine/Wedding at Cana/Cana/Turning water into wine;Walking on water;Feeding the five thousand/Feeding of the five thousand/Feeding the 5000/Loaves and fishes",
  "Raising of Lazarus/Lazarus/Raising Lazarus;Healing the blind/Blind man/Bartimaeus/Healing a blind man/Blind Bartimaeus",
  "Calming the storm/Stilling the storm/Storm;Healing the paralysed man/Paralysed man/Paralytic/Man lowered through the roof;Healing a leper/Leper/Lepers/Ten lepers",
  "Jairus' daughter/Raising of Jairus' daughter/Jairus;Miraculous catch of fish/Catch of fish/Great catch;Legion/Gerasene demoniac/Demoniac/Demons into pigs/Pigs;Centurion's servant/Centurion",
  "Woman with a haemorrhage/Bleeding woman/Woman who touched his cloak/Haemorrhage;Man with the withered hand/Withered hand;Widow's son at Nain/Widow of Nain/Nain;Cursing the fig tree/Fig tree",
  "Syrophoenician woman's daughter/Syrophoenician woman/Canaanite woman;High priest's servant's ear/Malchus/Healing the ear/Ear;Coin in the fish's mouth/Coin in a fish/Coin;Pool of Bethesda/Bethesda;Feeding the four thousand/Feeding the 4000"]],

["D", 1, "Name one of the Ten Commandments", [
  "Do not murder/Do not kill/Thou shalt not kill/Murder/Kill/You shall not murder/No killing;Do not steal/Thou shalt not steal/Steal/Stealing/Theft/You shall not steal",
  "Do not commit adultery/Adultery/Thou shalt not commit adultery/You shall not commit adultery;Honour your father and mother/Honour your parents/Honour thy father and mother/Parents/Respect your parents",
  "No other gods/Have no other gods/One God/You shall have no other gods before me/No other gods before me;Keep the Sabbath/Sabbath/Remember the Sabbath day/Keep the Sabbath holy/Remember the Sabbath;Do not covet/Coveting/Covet/Thou shalt not covet/You shall not covet",
  "Do not lie/Bear false witness/False witness/Do not bear false witness/Lying/Lie;No idols/Idols/Idolatry/Graven images/No graven images/Do not worship idols;Do not misuse God's name/Lord's name in vain/Do not take the Lord's name in vain/God's name/Blasphemy"],
  "Love your neighbour:That's from Leviticus 19, and Jesus' second great commandment;Love your enemies:That's from the Sermon on the Mount;Golden Rule:That's from the Sermon on the Mount;Turn the other cheek:That's from the Sermon on the Mount"],

["D", 1, "Name a group Jesus calls blessed in the Beatitudes", [
  "The meek/Meek;The poor in spirit/Poor in spirit/The poor/Poor",
  "The peacemakers/Peacemakers;Those who mourn/Mourners/Mourn/The mourning",
  "The merciful/Merciful;The pure in heart/Pure in heart/The pure/Pure",
  "Those who hunger for righteousness/Hungry for righteousness/Hunger and thirst for righteousness/Hunger and thirst/The hungry;The persecuted/Persecuted/Those who are persecuted/Persecuted for righteousness"]],

["D", 1, "Name one of the ‘I am’ sayings in John’s Gospel", [
  "Bread of life/The bread of life/Bread/I am the bread of life;Light of the world/The light of the world/Light/I am the light of the world",
  "Good shepherd/The good shepherd/Shepherd/I am the good shepherd",
  "The way, the truth and the life/Way truth life/The way/The truth/I am the way the truth and the life;Resurrection and the life/The resurrection and the life/Resurrection/I am the resurrection and the life",
  "The true vine/True vine/Vine/I am the vine/I am the true vine;The gate/The door/Gate/Door/Gate for the sheep/I am the gate/I am the door"],
  "Before Abraham was, I am:That's in John 8, but it isn't one of the seven pictures;Son of God:Jesus isn't given that as an 'I am' saying;King of the Jews:That's Pilate's title for him, not an 'I am' saying;Alpha and Omega:That's from Revelation, not John's Gospel"],

["D", 0, "Name a person or place in Bonhoeffer’s life", [
  "Adolf Hitler/Hitler;Berlin",
  "New York/Union Theological Seminary/Union Seminary/America;Flossenbürg/Flossenburg/Flossenbürg concentration camp;Finkenwalde",
  "Karl Barth/Barth;Martin Niemöller/Niemoller/Niemoeller;Eberhard Bethge/Bethge",
  "Tegel/Tegel Prison/Tegel Military Prison;Harlem/Abyssinian Baptist Church;George Bell/Bishop Bell/Bishop George Bell;Maria von Wedemeyer/Maria/Von Wedemeyer",
  "Hans von Dohnanyi/Dohnanyi/Von Dohnanyi;Reinhold Niebuhr/Niebuhr;Breslau;Buchenwald;London/Sydenham",
  "Admiral Canaris/Canaris/Wilhelm Canaris;Barcelona;Sabine/Sabine Leibholz/Sabine Bonhoeffer;Klaus Bonhoeffer/Klaus;Frank Fisher;Ettal/Ettal Abbey"]],

["D", 0, "Name an early Christian heresy", [
  "Arianism/Arian/Arians",
  "Gnosticism/Gnostic/Gnostics;Pelagianism/Pelagian",
  "Docetism/Docetic;Nestorianism/Nestorian",
  "Adoptionism;Manichaeism/Manicheism/Manichees/Manicheanism;Modalism/Sabellianism",
  "Marcionism/Marcion;Apollinarianism/Apollinarian;Donatism/Donatist/Donatists;Monophysitism/Eutychianism/Monophysite",
  "Montanism/Montanist;Ebionism/Ebionites;Monothelitism;Patripassianism;Semi-Pelagianism"]],

["D", 0, "Name a thinker on secularisation or religion in public life", [
  "Richard Dawkins/Dawkins;Sigmund Freud/Freud",
  "Christopher Hitchens/Hitchens;Karl Marx/Marx",
  "Max Weber/Weber;Rowan Williams/Williams;Auguste Comte/Comte",
  "Émile Durkheim/Durkheim/Emile Durkheim;Peter Berger/Berger;Charles Taylor/Taylor;A. C. Grayling/Grayling",
  "Grace Davie/Davie;Bryan Wilson/Wilson;Steve Bruce/Bruce;Jürgen Habermas/Habermas/Jurgen Habermas;John Rawls/Rawls;Alister McGrath/McGrath",
  "Andrew Copson/Copson;José Casanova/Casanova/Jose Casanova;Christopher Dawson/Dawson;Terry Eagleton/Eagleton;George Holyoake/Holyoake"]],

["D", 0, "Name a woman in the Bible", [
  "Mary/Virgin Mary/Mary mother of Jesus;Eve",
  "Mary Magdalene/Magdalene;Ruth;Sarah/Sarai",
  "Martha;Esther;Mary of Bethany;Elizabeth",
  "Delilah;Rachel;Rebekah/Rebecca;Leah;Miriam",
  "Hagar;Deborah;Bathsheba;Samaritan woman/Woman at the well;Phoebe;Naomi;Hannah;Rahab",
  "Junia;Priscilla/Prisca;Jephthah's daughter;Tamar;Huldah;Lydia;Jael"]]

];

if (typeof module !== "undefined" && module.exports) module.exports = THR_BANK;
