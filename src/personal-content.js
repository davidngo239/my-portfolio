import profileData from './assets/profile.json' with {type:'json'};
import professionalWorkData from './assets/professional-work.json' with {type:'json'};
export const profile=profileData;
export const professionalWork=professionalWorkData;
import additionalPhotos from './assets/additional-photos.json' with {type:'json'};
// Sample photos are temporary scenic images, not personal records.
export const memories = [
  {year:'01',title:'The beginning',image:'/images/journey/journey-01.jpg',caption:'Ảnh mẫu · Bạn sẽ thay bằng ảnh cá nhân và mốc năm thật.'},
  {year:'02',title:'Along the way',image:'/images/journey/journey-02.jpg',caption:'Ảnh mẫu · Một khoảnh khắc trên dòng thời gian.'},
  {year:'03',title:'A new perspective',image:'/images/journey/journey-03.jpg',caption:'Ảnh mẫu · Chờ ảnh và câu chuyện của bạn.'},
];
export const projects = [
  {title:'Space T',mobileDescription:'An interior platform for homeowners, design professionals and furniture.',type:'Company work / Full-stack engineering',description:'An interior platform connecting homeowners, design professionals and furniture - community, content and commerce in one experience.',url:'https://spacet.vn',details:'https://cv.anhdevcapital.com/projects/spacet',image:'/images/journey/spacet.png'},
  {title:'Anh Dev Capital',mobileDescription:'My personal platform for simulation tools, research and ideas.',type:'Personal platform',description:'Simulation tools, research and personal notes - a project I continue to shape.',url:'https://anhdevcapital.com/',image:'/images/anhdevcapital-logo.png'},
  {title:'AI Automation',mobileDescription:'A personal AI Automation project, currently in development.',type:'In development',description:'An ongoing personal project. More details and the project link are coming later.',url:null,image:null},
];
export { default as credentials } from './assets/credentials.json' with {type:'json'};

export const galleryPhotos = [
  ['Mountain air','journey-01.jpg'],['Quiet water','journey-02.jpg'],['Forest light','journey-03.jpg'],
  ['Open fields','journey-04.jpg'],['Deep woods','journey-05.jpg'],['By the sea','journey-06.jpg'],
  ['Still waters','journey-07.jpg'],['Above the clouds','journey-08.jpg'],['Moving pictures','journey-09.jpg'],
].map(([title,file])=>({title,image:'/images/journey/'+file,sample:true})).concat(additionalPhotos);
