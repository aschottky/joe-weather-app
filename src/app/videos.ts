// Hero video loops: what we use, where it came from, and which slice becomes the loop.
// This is both the app's lookup table and the encode manifest (scripts/make-videos.ts),
// and it doubles as the credits list. Pexels, Mixkit and Coverr free-licence clips only:
// free for commercial use, no attribution required, self-hosted.
//

import type { Sky } from '../sky.js';

export interface Clip {
  source: 'pexels' | 'mixkit' | 'coverr';
  id: string;
  page: string;
  title: string;
  creator?: string;
  /** Seconds into the source where the loop starts, and how long a slice to take. */
  start: number;
  dur: number;
}

type ActivityVideo = { default: string } & Partial<Record<Sky, string>>;

const clip = (source: Clip['source'], id: string, page: string, title: string, creator: string | undefined, start: number, dur: number): Clip => ({
  source, id, page, title, creator, start, dur,
});
const pexels = (id: string, slug: string, title: string, creator: string, start: number, dur: number) =>
  clip('pexels', id, `https://www.pexels.com/video/${slug}-${id}/`, title, creator, start, dur);
const mixkit = (id: string, slug: string, title: string, start: number, dur: number) =>
  clip('mixkit', id, `https://mixkit.co/free-stock-video/${slug}-${id}/`, title, undefined, start, dur);

/** Every activity loop, keyed by source + id (the file name under /video/clip/). */
export const CLIPS: Record<string, Clip> = {
  p12628499: clip('pexels', '12628499', 'https://www.pexels.com/video/drone-footage-of-people-surfing-waves-in-hawaii-12628499/', 'Drone Footage of People Surfing Waves in Hawaii', 'Advancer Drones', 0, 12),
  p35257514: clip('pexels', '35257514', 'https://www.pexels.com/video/silhouette-of-surfer-with-surfboard-on-beach-at-dusk-35257514/', 'Silhouette of Surfer with Surfboard on Beach at Dusk', '정규송 Nui MALAMA', 0, 11.76),
  p4927242: clip('pexels', '4927242', 'https://www.pexels.com/video/a-man-paddling-on-a-surfboard-4927242/', 'A Man Paddling on a Surfboard', 'ROMAN ODINTSOV', 0, 12),
  cNUOauKdyAr: clip('coverr', 'NUOauKdyAr', 'https://coverr.co/videos/male-surfer-nuoaukdyar', 'Male surfer', undefined, 0, 12),
  p14435086: clip('pexels', '14435086', 'https://www.pexels.com/video/surfer-at-juno-beach-florida-14435086/', 'Surfer at Juno Beach Florida', 'The4KTravelChannel Travel', 0, 12),
  p2675510: clip('pexels', '2675510', 'https://www.pexels.com/video/surfers-riding-the-waves-on-a-foggy-day-2675510/', 'Surfers Riding The Waves On A Foggy Day', 'Mixkit -Free Video Assets', 0, 12),
  p5285842: clip('pexels', '5285842', 'https://www.pexels.com/video/people-surfing-on-the-beach-in-a-gloomy-weather-5285842/', 'People Surfing on the Beach in a Gloomy Weather', 'WeStarMoney  Rec', 0, 12),
  p11860923: clip('pexels', '11860923', 'https://www.pexels.com/video/surfing-on-lofoten-islands-11860923/', 'Surfing on Lofoten Islands', 'Cristian Manieri', 0, 12),
  p5679515: clip('pexels', '5679515', 'https://www.pexels.com/video/a-woman-carrying-her-surfboard-5679515/', 'A Woman Carrying Her Surfboard', 'Kampus Production', 0, 12),
  p14277501: clip('pexels', '14277501', 'https://www.pexels.com/video/kitesurfing-on-sea-shore-14277501/', 'Kitesurfing on Sea Shore', 'Mika Mark', 0, 10.67),
  p11168985: clip('pexels', '11168985', 'https://www.pexels.com/video/kitesurfing-in-sea-at-sunset-11168985/', 'Kitesurfing in Sea at Sunset', 'Jorge Pulido', 0, 10.46),
  p19756426: clip('pexels', '19756426', 'https://www.pexels.com/video/a-person-kiteboarding-in-the-ocean-at-sunset-19756426/', 'A person kiteboarding in the ocean at sunset', 'Serg Alesenko', 0, 8.71),
  p34368559: clip('pexels', '34368559', 'https://www.pexels.com/video/exciting-windsurfing-and-kitesurfing-adventure-at-sea-34368559/', 'Exciting Windsurfing and Kitesurfing Adventure at Sea', 'Xavier Pad', 0, 11.15),
  p26886024: clip('pexels', '26886024', 'https://www.pexels.com/video/a-person-is-kite-surfing-on-a-lake-26886024/', 'A person is kite surfing on a lake', 'Rustem Muratov', 0, 12),
  p20480080: clip('pexels', '20480080', 'https://www.pexels.com/video/ski-on-a-frozen-sea-and-20480080/', 'Ski on a frozen sea and', 'Danny Photography', 0, 12),
  p11422957: clip('pexels', '11422957', 'https://www.pexels.com/video/people-practising-snowkiting-in-a-snow-covered-landscape-11422957/', 'People Practising Snowkiting in a Snow Covered Landscape', 'Serg Alesenko', 0, 12),
  p19875769: clip('pexels', '19875769', 'https://www.pexels.com/video/a-group-of-people-kite-surfing-on-the-beach-19875769/', 'A group of people kite surfing on the beach', 'Serg Alesenko', 2, 10),
  p30272692: clip('pexels', '30272692', 'https://www.pexels.com/video/drone-view-of-kayaker-on-pristine-lake-30272692/', 'Drone View of Kayaker on Pristine Lake', 'Stephen Martin', 0, 12),
  p29716331: clip('pexels', '29716331', 'https://www.pexels.com/video/peaceful-kayaking-at-sunset-scenic-lake-29716331/', 'Peaceful Kayaking at Sunset Scenic Lake', '정규송 Nui MALAMA', 0, 12),
  p36862411: clip('pexels', '36862411', 'https://www.pexels.com/video/tranquil-paddleboarding-on-calm-lake-36862411/', 'Tranquil Paddleboarding on Calm Lake', 'Mike Art 🎥 Visual Creator | Photography and Video 📸', 0, 12),
  p6093389: clip('pexels', '6093389', 'https://www.pexels.com/video/person-paddling-a-kayak-6093389/', 'Person Paddling a Kayak', 'K', 0, 12),
  p12313502: clip('pexels', '12313502', 'https://www.pexels.com/video/a-man-kayaking-in-a-lake-on-a-misty-morning-12313502/', 'A Man Kayaking in a Lake on a Misty Morning', 'NORLING Fishing', 0, 7.28),
  p38976746: clip('pexels', '38976746', 'https://www.pexels.com/video/people-in-inflatable-raft-on-rainy-lake-38976746/', 'People in Inflatable Raft on Rainy Lake', 'Somogro Bangladesh', 0, 12),
  p6770651: clip('pexels', '6770651', 'https://www.pexels.com/video/a-man-kayaking-in-the-ocean-6770651/', 'A Man Kayaking in the Ocean', 'K', 0, 12),
  p39428901: clip('pexels', '39428901', 'https://www.pexels.com/video/serene-fly-fishing-at-mountain-lake-in-wyoming-39428901/', 'Serene Fly Fishing at Mountain Lake in Wyoming', 'Alex Moliski', 0, 12),
  p6831202: clip('pexels', '6831202', 'https://www.pexels.com/video/people-ice-fishing-at-night-6831202/', 'People Ice Fishing at Night', 'Tima Miroshnichenko', 0, 12),
  p4210478: clip('pexels', '4210478', 'https://www.pexels.com/video/silhouette-of-a-man-fishing-4210478/', 'Silhouette of a Man Fishing', 'K', 0, 12),
  p4828293: clip('pexels', '4828293', 'https://www.pexels.com/video/a-man-is-fishing-in-a-river-4828293/', 'A man is fishing in a river', 'cottonbro studio', 0, 12),
  p28646256: clip('pexels', '28646256', 'https://www.pexels.com/video/fishing-at-cove-island-park-on-a-cloudy-morning-28646256/', 'Fishing at Cove Island Park on a Cloudy Morning', 'David Kanigan', 0, 12),
  p18132574: clip('pexels', '18132574', 'https://www.pexels.com/video/fishing-in-lake-segara-anak-18132574/', 'Fishing in Lake Segara Anak', 'Amri Marihot Jati', 0, 11.21),
  p6831193: clip('pexels', '6831193', 'https://www.pexels.com/video/a-man-fishing-in-the-snow-6831193/', 'A Man Fishing in the Snow', 'Tima Miroshnichenko', 0, 12),
  cARS3vqtDXE: clip('coverr', 'ARS3vqtDXE', 'https://coverr.co/videos/waves-crashing-on-the-rocks-as-a-fisherman-tries-to-fish-ars3vqtdxe', 'Waves crashing on the rocks as a fisherman tries to fish', undefined, 0, 12),
  p20261522: clip('pexels', '20261522', 'https://www.pexels.com/video/4k-rec-709-wildlife-20261522/', '4k, rec .709 wildlife', 'FishhuntFlorida Outdoors', 0, 10.22),
  p30006732: clip('pexels', '30006732', 'https://www.pexels.com/video/peaceful-deer-grazing-in-open-field-scenery-30006732/', 'Peaceful Deer Grazing in Open Field Scenery', 'Alin Buda', 0, 12),
  p6200833: clip('pexels', '6200833', 'https://www.pexels.com/video/men-walking-while-holding-guns-6200833/', 'Men Walking while Holding Guns', 'Tima Miroshnichenko', 0, 12),
  p6200843: clip('pexels', '6200843', 'https://www.pexels.com/video/a-hunter-posing-with-his-dog-and-a-shotgun-6200843/', 'A Hunter Posing with his Dog and a Shotgun', 'Tima Miroshnichenko', 0, 10.11),
  p6200853: clip('pexels', '6200853', 'https://www.pexels.com/video/men-walking-with-a-dog-6200853/', 'Men Walking with a Dog', 'Tima Miroshnichenko', 0, 10.51),
  p39353052: clip('pexels', '39353052', 'https://www.pexels.com/video/backpacker-hiking-scenic-wasatch-mountains-39353052/', 'Backpacker Hiking Scenic Wasatch Mountains', 'Alex Moliski', 0, 9.89),
  p4909241: clip('pexels', '4909241', 'https://www.pexels.com/video/a-woman-walking-down-a-trail-at-sunset-4909241/', 'A woman walking down a trail at sunset', 'Taryn Elliott', 0, 8.2),
  p39157929: clip('pexels', '39157929', 'https://www.pexels.com/video/epic-andean-trekking-adventure-in-ecuador-39157929/', 'Epic Andean Trekking Adventure in Ecuador', 'Florian Delée', 0, 12),
  p9130069: clip('pexels', '9130069', 'https://www.pexels.com/video/person-hiking-in-the-mountains-9130069/', 'Person Hiking In the Mountains', 'Dario Fernandez Ruz', 0, 12),
  p26508104: clip('pexels', '26508104', 'https://www.pexels.com/video/hiker-with-trekking-poles-walking-in-misty-forest-in-the-mountains-almaty-kazakhstan-26508104/', 'Hiker with trekking poles walking in misty forest in the mountains, Almaty, Kazakhstan', 'Alexander Buzurnyuk', 0, 12),
  p20091046: clip('pexels', '20091046', 'https://www.pexels.com/video/a-person-walking-down-a-wet-road-in-the-rain-20091046/', 'A person walking down a wet road in the rain', 'Ahmed ؜', 0, 12),
  p6506240: clip('pexels', '6506240', 'https://www.pexels.com/video/a-woman-walking-in-the-forest-while-snowing-6506240/', 'A Woman Walking in the Forest While Snowing', 'Martina Tomšič', 0, 12),
  p12967968: clip('pexels', '12967968', 'https://www.pexels.com/video/person-walking-under-clouds-on-sky-12967968/', 'Person Walking under Clouds on Sky', 'Mohammad Husaini', 0, 12),
  p30694240: clip('pexels', '30694240', 'https://www.pexels.com/video/solo-runner-on-scenic-dirt-road-in-nature-30694240/', 'Solo Runner on Scenic Dirt Road in Nature', 'Logan Voss', 0, 12),
  p32408819: clip('pexels', '32408819', 'https://www.pexels.com/video/drone-footage-of-sunset-trail-run-in-utah-32408819/', 'Drone Footage of Sunset Trail Run in Utah', 'Alex Moliski', 0, 7.89),
  p9950685: clip('pexels', '9950685', 'https://www.pexels.com/video/man-running-on-small-footpath-in-mountains-9950685/', 'Man Running on Small Footpath in Mountains', 'cottonbro studio', 0, 10.39),
  p31990568: clip('pexels', '31990568', 'https://www.pexels.com/video/drone-view-of-runners-in-misty-forest-trail-31990568/', 'Drone View of Runners in Misty Forest Trail', 'Florian Delée', 0, 12),
  p6615844: clip('pexels', '6615844', 'https://www.pexels.com/video/a-happy-woman-running-freely-at-the-snowy-pathway-6615844/', 'A Happy Woman Running Freely at the Snowy Pathway', 'Yan Krukau', 0, 12),
  p8637378: clip('pexels', '8637378', 'https://www.pexels.com/video/man-wearing-sportswear-running-at-the-beach-8637378/', 'Man Wearing Sportswear Running at the Beach', 'Kampus Production', 0, 12),
  p29887184: clip('pexels', '29887184', 'https://www.pexels.com/video/scenic-mountain-road-biking-adventure-29887184/', 'Scenic Mountain Road Biking Adventure', 'Florian Delée', 0, 12),
  p5859160: clip('pexels', '5859160', 'https://www.pexels.com/video/drone-footage-of-a-person-biking-on-asphalt-road-5859160/', 'Drone Footage of a Person Biking on Asphalt Road', 'Evgenia Kirpichnikova', 0, 12),
  p37714959: clip('pexels', '37714959', 'https://www.pexels.com/video/cyclist-riding-alone-on-country-road-in-spring-37714959/', 'Cyclist Riding Alone on Country Road in Spring', 'Efrem  Efre', 0, 12),
  p4787320: clip('pexels', '4787320', 'https://www.pexels.com/video/bikers-riding-in-the-sea-bay-4787320/', 'Bikers Riding In The Sea Bay', 'Martina Tomšič', 0, 8.13),
  p10177679: clip('pexels', '10177679', 'https://www.pexels.com/video/two-men-with-bicycles-in-mountains-10177679/', 'Two Men With Bicycles in Mountains', 'khanhhoangminh', 0, 12),
  p19725470: clip('pexels', '19725470', 'https://www.pexels.com/video/rumeli-feneri-bisikletciler-19725470/', 'Rumeli Feneri bisikletçiler', 'Bilal Furkan KOŞAR', 0, 10.97),
  p11081455: clip('pexels', '11081455', 'https://www.pexels.com/video/cyclist-in-forest-on-snow-11081455/', 'Cyclist in Forest on Snow', 'Åke Wall', 0, 12),
  p39428906: clip('pexels', '39428906', 'https://www.pexels.com/video/camping-by-serene-lake-in-mountain-landscape-39428906/', 'Camping by Serene Lake in Mountain Landscape', 'Alex Moliski', 0, 10.38),
  p35687875: clip('pexels', '35687875', 'https://www.pexels.com/video/starry-night-camping-timelapse-under-milky-way-35687875/', 'Starry Night Camping Timelapse Under Milky Way', 'Emre Ayata', 0, 9.68),
  p34173611: clip('pexels', '34173611', 'https://www.pexels.com/video/tent-camping-in-grand-teton-national-park-at-sunset-34173611/', 'Tent Camping in Grand Teton National Park at Sunset', 'Alex Moliski', 0, 9.26),
  p855549: clip('pexels', '855549', 'https://www.pexels.com/video/camping-site-view-855549/', 'Camping Site View', 'Pixabay', 5, 8.2),
  p6968181: clip('pexels', '6968181', 'https://www.pexels.com/video/person-camping-in-the-forest-6968181/', 'Person Camping in the Forest', 'Be The Observer', 0, 12),
  p7787004: clip('pexels', '7787004', 'https://www.pexels.com/video/a-elderly-man-reading-outdoors-7787004/', 'A Elderly Man Reading Outdoors', 'Kampus Production', 0, 10.2),
  p8961668: clip('pexels', '8961668', 'https://www.pexels.com/video/a-view-of-rain-from-the-tent-8961668/', 'A View of Rain From the Tent', 'Yaroslav Shuraev', 0, 12),
  p11676592: clip('pexels', '11676592', 'https://www.pexels.com/video/man-making-camp-in-mountains-11676592/', 'Man Making Camp in Mountains', 'Ezmari Nabizadeh', 0, 12),
  p5419248: clip('pexels', '5419248', 'https://www.pexels.com/video/close-up-video-of-a-camping-tent-5419248/', 'Close-Up Video of a Camping Tent', 'Yaroslav Shuraev', 0, 12),
  p9121395: clip('pexels', '9121395', 'https://www.pexels.com/video/silhouette-of-a-man-and-a-telescope-9121395/', 'Silhouette of a Man and a Telescope', 'Pavel Danilyuk', 0, 12),
  p9121266: clip('pexels', '9121266', 'https://www.pexels.com/video/a-man-using-his-laptop-on-a-camping-site-9121266/', 'A Man Using His Laptop on a Camping Site', 'Pavel Danilyuk', 0, 12),
  p38749550: clip('pexels', '38749550', 'https://www.pexels.com/video/timelapse-of-the-milky-way-galaxy-at-night-38749550/', 'Timelapse of the Milky Way Galaxy at Night', 'Agnieszka Taggart', 0, 8.03),
  p28492331: clip('pexels', '28492331', 'https://www.pexels.com/video/northern-lights-timelapse-28492331/', 'Northern lights timelapse', 'T Honkamies', 0, 10),
  p5700940: clip('pexels', '5700940', 'https://www.pexels.com/video/aurora-borealis-forms-in-the-sky-5700940/', 'Aurora Borealis Forms in the Sky', 'Nico Becker', 0, 7.32),
  m4040: clip('mixkit', '4040', 'https://mixkit.co/free-stock-video/aurora-borealis-at-dawn-4040/', 'Aurora borealis at dawn', undefined, 0, 11.38),
  p34794659: clip('pexels', '34794659', 'https://www.pexels.com/video/stunning-southern-lights-over-queenstown-lake-34794659/', 'Stunning Southern Lights Over Queenstown Lake', 'Eclipse Chasers', 0, 12),
  p11860943: clip('pexels', '11860943', 'https://www.pexels.com/video/mountain-and-aurora-borealis-11860943/', 'Mountain and Aurora Borealis', 'Cristian Manieri', 0, 7.91),
  p4274798: clip('pexels', '4274798', 'https://www.pexels.com/video/ski-montagne-skier-piste-de-ski-4274798/', 'Mountain Skiing On Snow Covered Mountains', 'Adrien JACTA', 0, 12),
  p36272880: clip('pexels', '36272880', 'https://www.pexels.com/video/winter-night-ski-slope-timelapse-with-mountains-36272880/', 'Winter Night Ski Slope Timelapse with Mountains', 'Clément Proust', 4, 12),
  p6774606: clip('pexels', '6774606', 'https://www.pexels.com/video/people-skiing-6774606/', 'People Skiing', 'Sim Sam', 0, 12),
  p11734964: clip('pexels', '11734964', 'https://www.pexels.com/video/a-skier-going-up-a-snow-covered-mountain-11734964/', 'A Skier Going up a Snow Covered Mountain', 'Frank J', 0, 7.26),
  p11943901: clip('pexels', '11943901', 'https://www.pexels.com/video/ski-slope-in-winter-11943901/', 'Ski Slope in Winter', 'Ella Wei', 0, 12),
  p26707584: clip('pexels', '26707584', 'https://www.pexels.com/video/skiers-walk-through-heavy-snow-storm-in-gulmarg-kashmir-26707584/', 'Skiers walk through Heavy Snow Storm in Gulmarg kashmir', 'Haziq Farooqi', 0, 12),
  p36525750: clip('pexels', '36525750', 'https://www.pexels.com/video/aerial-drone-view-of-snowy-ski-resort-slopes-36525750/', 'Aerial Drone View of Snowy Ski Resort Slopes', 'K', 0, 12),
  p31990571: clip('pexels', '31990571', 'https://www.pexels.com/video/foggy-forest-run-in-fontainebleau-france-31990571/', 'Foggy forest run in Fontainebleau', 'Florian Delée', 0.5, 11.5),
};

/**
 * Each activity's loop per sky. `default` is its pleasant-weather loop, and a sky can point back
 * to it. A sky that isn't listed shows that sky's weather loop instead: storms (nobody's out in
 * lightning) and the combinations with no honest footage.
 */
export const ACTIVITY_VIDEO: Record<string, ActivityVideo> = {
  surf: { default: 'p12628499', 'clear-day': 'p12628499', 'clear-night': 'p35257514', 'golden-hour': 'p4927242', 'partly-cloudy': 'cNUOauKdyAr', 'overcast': 'p14435086', 'fog': 'p2675510', 'rain': 'p5285842', 'snow': 'p11860923', 'windy': 'p5679515' },
  kite: { default: 'p14277501', 'clear-day': 'p14277501', 'clear-night': 'p11168985', 'golden-hour': 'p19756426', 'partly-cloudy': 'p34368559', 'overcast': 'p26886024', 'fog': 'p20480080', 'snow': 'p11422957', 'windy': 'p19875769' },
  paddle: { default: 'p30272692', 'clear-day': 'p30272692', 'golden-hour': 'p29716331', 'partly-cloudy': 'p36862411', 'overcast': 'p6093389', 'fog': 'p12313502', 'rain': 'p38976746', 'windy': 'p6770651' },
  fishing: { default: 'p39428901', 'clear-day': 'p39428901', 'clear-night': 'p6831202', 'golden-hour': 'p4210478', 'partly-cloudy': 'p4828293', 'overcast': 'p28646256', 'fog': 'p18132574', 'snow': 'p6831193', 'windy': 'cARS3vqtDXE' },
  hunting: { default: 'p30006732', 'clear-day': 'p30006732', 'golden-hour': 'p20261522', 'partly-cloudy': 'p30006732', 'overcast': 'p6200833', 'fog': 'p6200843', 'snow': 'p6200853', 'windy': 'default' },
  hike: { default: 'p39353052', 'clear-day': 'p39353052', 'golden-hour': 'p4909241', 'partly-cloudy': 'p39157929', 'overcast': 'p9130069', 'fog': 'p26508104', 'rain': 'p20091046', 'snow': 'p6506240', 'windy': 'p12967968' },
  run: { default: 'p30694240', 'clear-day': 'p30694240', 'golden-hour': 'p32408819', 'partly-cloudy': 'p9950685', 'overcast': 'p31990571', 'fog': 'p31990568', 'snow': 'p6615844', 'windy': 'p8637378' },
  bike: { default: 'p29887184', 'clear-day': 'p29887184', 'golden-hour': 'p5859160', 'partly-cloudy': 'p37714959', 'overcast': 'p4787320', 'fog': 'p10177679', 'rain': 'p19725470', 'snow': 'p11081455', 'windy': 'default' },
  camping: { default: 'p39428906', 'clear-day': 'p39428906', 'clear-night': 'p35687875', 'golden-hour': 'p34173611', 'partly-cloudy': 'p855549', 'overcast': 'p6968181', 'fog': 'p7787004', 'rain': 'p8961668', 'snow': 'p11676592', 'windy': 'p5419248' },
  stargazing: { default: 'p9121395', 'clear-day': 'default', 'clear-night': 'p9121395', 'golden-hour': 'p9121266', 'partly-cloudy': 'p38749550', 'windy': 'default' },
  aurora: { default: 'p28492331', 'clear-day': 'default', 'clear-night': 'p5700940', 'golden-hour': 'm4040', 'partly-cloudy': 'p34794659', 'snow': 'p11860943', 'windy': 'default' },
  ski: { default: 'p4274798', 'clear-day': 'p4274798', 'clear-night': 'p36272880', 'golden-hour': 'p6774606', 'partly-cloudy': 'p11734964', 'overcast': 'p11943901', 'snow': 'p26707584', 'windy': 'p36525750' },
};

/** One loop per sky: the welcome hero (visitor's local weather) and the fallback for any activity. */
export const WEATHER_CLIPS: Record<Sky, Clip> = {
  'clear-day': pexels('35225343', 'scenic-aerial-view-of-mountain-range-with-blue-sky', 'Mountain range with blue sky', 'Dancing Sky', 0, 12),
  'clear-night': mixkit('1704', 'night-sky-with-stars-at-a-calm-lake-time-lapse', 'Night sky with stars at a calm lake', 0, 12),
  'golden-hour': pexels('17897623', 'a-sunrise-over-a-valley-with-fog-and-hills', 'Sunrise over a valley with fog and hills', 'Tom Fisk', 1, 11),
  'partly-cloudy': mixkit('26108', 'blue-sky-background-as-the-clouds-travel-blown-by-the', 'Clouds travelling across a blue sky', 0, 9),
  overcast: pexels('34916875', 'dramatic-overcast-sky-with-moving-clouds', 'Dramatic overcast sky with moving clouds', 'Altaf Shah', 5, 11),
  fog: pexels('38214440', 'misty-green-hills-under-dense-fog', 'Misty green hills under dense fog', 'Muhammed Shasal A V', 0, 9),
  rain: mixkit('22729', 'gloomy-forest-full-of-trees-during-a-rainy-afternoon', 'Forest on a rainy afternoon', 0, 11),
  storm: pexels('30487402', 'dramatic-night-sky-timelapse-with-lightning', 'Night sky timelapse with lightning', 'Luz Calor Som', 0, 10),
  snow: pexels('30181650', 'serene-winter-forest-with-falling-snow', 'Winter forest with falling snow', 'Brixiv', 2, 11),
  windy: pexels('35781756', 'windy-field-of-tall-brown-grass-swaying', 'Tall grass swaying in the wind', '정규송 Nui MALAMA', 2, 11),
};

/** Bump when re-encoding so browsers fetch the new files (they're cached immutably). */
export const VIDEO_VERSION = 'v1';

export type VideoKind = 'clip' | 'wx';
export const videoPath = (kind: VideoKind, key: string) => `/video/${kind}/${key}-${VIDEO_VERSION}.mp4`;
export const posterPath = (kind: VideoKind, key: string) => `/video/${kind}/${key}-${VIDEO_VERSION}.jpg`;

/** The loop for an activity under a sky (unknown sky: its default loop). */
export function activityVideo(activity: string, sky?: Sky): { kind: VideoKind; key: string } | null {
  const a = ACTIVITY_VIDEO[activity];
  if (!a) return sky ? { kind: 'wx', key: sky } : null;
  if (!sky) return { kind: 'clip', key: a.default };
  const pick = a[sky];
  if (pick === 'default') return { kind: 'clip', key: a.default };
  return pick ? { kind: 'clip', key: pick } : { kind: 'wx', key: sky };
}
