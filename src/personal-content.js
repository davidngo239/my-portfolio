import profileData from './assets/profile.json' with {type: 'json'};
import professionalWorkData from './assets/professional-work.json' with {type: 'json'};
export const profile = profileData;
export const professionalWork = professionalWorkData;
import additionalPhotos from './assets/additional-photos.json' with {type: 'json'};
// Sample photos are temporary scenic images, not personal records.
export const memories = [
  { year: '01', title: 'The beginning', image: '/images/journey/journey-01.jpg', caption: 'Ảnh mẫu · Bạn sẽ thay bằng ảnh cá nhân và mốc năm thật.' },
  { year: '02', title: 'Along the way', image: '/images/journey/journey-02.jpg', caption: 'Ảnh mẫu · Một khoảnh khắc trên dòng thời gian.' },
  { year: '03', title: 'A new perspective', image: '/images/journey/journey-03.jpg', caption: 'Ảnh mẫu · Chờ ảnh và câu chuyện của bạn.' },
];
export const projects = [
  { title: 'Space T', mobileDescription: 'From a first design idea to a furnished room. My engineering work helped bring those steps together on Space T.', type: 'Company work / Full-stack engineering', description: 'Furnishing a home starts long before checkout. At Space T, my engineering work helped connect the places where homeowners find inspiration, meet design firms and shop for furniture.', url: 'https://spacet.vn', details: 'https://cv.anhdevcapital.com/projects/spacet', image: '/images/journey/spacet.png' },
  { title: 'Anh Dev Capital', mobileDescription: 'A personal research space where interactive simulations let readers change the assumptions and see what follows.', type: 'Personal platform', description: 'Some questions are easier to explore by changing the inputs. Anh Dev Capital pairs research notes with interactive simulations so readers can test an assumption for themselves and see how it changes the outcome.', url: 'https://anhdevcapital.com/', image: '/images/anhdevcapital-logo.png' },
  { title: 'AGI Agents', portfolioCount: '200+', mobileDescription: 'An AI automation project built around a practical question: when should a workflow stop and hand a decision back?', type: 'In development', description: 'An automation earns trust at the point where it needs to stop. This project explores how AI can carry routine work forward, flag exceptions and hand a decision back with enough context for someone to act.', url: null, image: null },
];
export { default as credentials } from './assets/credentials.json' with {type: 'json'};

export const galleryPhotos = [
  ['Mountain air', 'journey-01.jpg'], ['Quiet water', 'journey-02.jpg'], ['Forest light', 'journey-03.jpg'],
  ['Open fields', 'journey-04.jpg'], ['Deep woods', 'journey-05.jpg'], ['By the sea', 'journey-06.jpg'],
  ['Still waters', 'journey-07.jpg'], ['Above the clouds', 'journey-08.jpg'], ['Moving pictures', 'journey-09.jpg'],
].map(([title, file]) => ({ title, image: '/images/journey/' + file, sample: true })).concat(additionalPhotos);
