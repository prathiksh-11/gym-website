/**
 * Single source of truth for Game On Fitness branch facts.
 *
 * Every public surface (branch pages, cards, footer, metadata, sitemap and,
 * later, structured data) must read from this file so facts cannot drift.
 */
import {
  Dumbbell,
  Activity,
  ShowerHead,
  Lock,
  ThermometerSun,
  Users,
  Compass,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { IMAGES } from '../components/image_constant';
import { BRANCH_SLUG_LIST, type BranchSlug } from './branch-slugs';

export type { BranchSlug };

export const SITE_URL = 'https://gameonfitness.in';

export interface BranchInfo {
  name: string;
  location: string;
  address: string;
  phone: string;
  comfort: string;
  tagline: string;
  hours: { day: string; time: string }[];
  team: { name: string; role: string; image: string }[];
  programs: { category: string; items: string[] }[];
  facilities: { name: string; icon: LucideIcon }[];
  gallery: string[];
  pricing?: { duration: string; price: string }[];
  mapUrl: string;
  mapsLink: string;
}

export const branchData: Record<BranchSlug, BranchInfo> = {

  'arekere': {

    name: 'Game On Fitness - Arekere',

    location: 'Arekere, Bengaluru',

    address: 'No.97,1st & 2nd floor, Saibaba Temple road, 2nd Main, Royal Residency Layout BTM 4th Stage, 80, Feet Rd, near Arekere, Bengaluru, Karnataka 560076',

    phone: '+91 8861737392',

    comfort: 'Normal',

    tagline: 'IT\'S ALL ABOUT WHAT YOU CAN ACHIEVE EMPOWER YOURSELF TO MAKE THE CHANGE YOU NEED TO MAKE',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Chethan Kumar', role: 'Personal Trainer', image: IMAGES.Arekere.trainer1 },

      { name: 'Vinod', role: 'Personal Trainer', image: IMAGES.Arekere.trainer2 },

      { name: 'Abhi', role: 'Personal Trainer & General Trainer', image: IMAGES.Arekere.trainer3 },

      { name: 'Samhitaa', role: 'Personal Trainer & General Trainer', image: IMAGES.Arekere.trainer4 },

      { name: 'Shakir Ahmed', role: 'Personal Trainer', image: IMAGES.Arekere.trainer5 },

      { name: 'Abhishek', role: 'Personal Trainer', image: IMAGES.Arekere.trainer6 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Viper Training', 'Kettlebell', 'Battle Rope'],

      },

      {

        category: 'Group Classes',

        items: ['Zumba', 'Pilates', 'Latin Bolly', 'HIIT', 'Dance Fit', 'Yoga', 'Power Yoga', 'Bolly-Beats', 'Tae Bo', 'Tabata', 'Bootcamp', 'CrossFit', 'Circuit Training', 'ABT', 'Dance Fitness'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

      { name: 'Group Classes', icon: Users },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,000' },

      { duration: '3 Months', price: '₹6,000' },

      { duration: '6 Months', price: '₹7,500' },

      { duration: '12 Months', price: '₹9,500' },

    ],

    gallery: [

      IMAGES.Arekere.img1,

      IMAGES.Arekere.img2,

      IMAGES.Arekere.img4,

      IMAGES.Arekere.img5,

      IMAGES.Arekere.img7,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.59!3d12.87!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDUyJzEyLjAiTiA3N8KwMzUnMjQuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/XKryGG1gFoAJpgUL7?g_st=ac',

  },

  'vijaya-bank-layout': {

    name: 'Game On Fitness Premium Club - Vijaya Bank Layout',

    location: 'Vijaya Bank Layout, Bengaluru',

    address: '3rd floor, 8883 886, Bannerghatta Rd, Vijaya Bank Layout, Bilekahalli, Bengaluru, Karnataka 560076',

    phone: '+91 9035279516',

    comfort: 'Premium',

    tagline: 'Game On Fitness is dedicated to covering the full fitness landscape, regularly introducing fans to new trends in training, nutrition, gear and technology',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Shivam', role: 'Personal Trainer', image: IMAGES.VijayaBankLayout.trainer1 },

      { name: 'Nithul', role: 'Personal Trainer', image: IMAGES.VijayaBankLayout.trainer2 },

      { name: 'Jeevan', role: 'Personal Trainer', image: IMAGES.VijayaBankLayout.trainer3 },

      { name: 'Kabir', role: 'Personal Trainer', image: IMAGES.VijayaBankLayout.trainer4 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Viper Training'],

      },

      {

        category: 'Group Classes',

        items: ['Zumba', 'Yoga', 'Power Yoga', 'HIIT', 'Dance Fitness', 'Tabata', 'Circuit Training', 'ABT'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

      { name: 'Transformation', icon: Activity },

      { name: 'GX Studio', icon: Users },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,000' },

      { duration: '3 Months', price: '₹5,500' },

      { duration: '6 Months', price: '₹7,000' },

      { duration: '12 Months', price: '₹9,000' },

    ],

    gallery: [

      IMAGES.VijayaBankLayout.img5,

      IMAGES.VijayaBankLayout.img6,

      IMAGES.VijayaBankLayout.img7,

      IMAGES.VijayaBankLayout.img9,

      IMAGES.VijayaBankLayout.imgMirror,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.60!3d12.88!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDUyJzQ4LjAiTiA3N8KwMzYnMDAuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/U9SGXjKByrrZr3EN7?g_st=ac',

  },

  'btm-layout-1': {
    name: 'Game On Fitness Premium Club - BTM 1st Stage',

    location: 'BTM 1st Stage, Bengaluru',

    address: 'Gangotri Bar And Restaurant, Ground, 8th Cross Rd, Old Madiwala, Maruti Nagar, 1st Stage, BTM 1st Stage, Bengaluru, Karnataka 560068',

    phone: '+91 9036054799',

    comfort: 'Premium',

    tagline: 'WE TRAIN YOU SMARTER, NOT HARDER!',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Basith', role: 'Personal Trainer', image: IMAGES.BTM1.trainer1 },

      { name: 'Santhosh', role: 'Personal Trainer', image: IMAGES.BTM1.trainer2 },

      { name: 'Preetam', role: 'Personal trainer', image: IMAGES.BTM1.trainer3 },

      { name: 'Thilak', role: 'Personal Trainer', image: IMAGES.BTM1.trainer4 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Kettlebell', 'Battle Rope'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Functional Training', icon: Activity },

      { name: 'Group Classes', icon: Users },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,000' },

      { duration: '3 Months', price: '₹5,500' },

      { duration: '6 Months', price: '₹7,000' },

      { duration: '12 Months', price: '₹9,500' },

    ],

    gallery: [

      IMAGES.BTM1.img1,

      IMAGES.BTM1.img3,

      IMAGES.BTM1.img4,

      IMAGES.BTM1.img6,

      IMAGES.BTM1.img7,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.61!3d12.89!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDUzJzI0LjAiTiA3N8KwMzYnMzYuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/12ugVxTwMYAHkgrZA?g_st=ac',

  },

  'btm-layout-2': {

    name: 'Game On Fitness Premium Club - BTM 2nd Stage',

    location: 'BTM 2nd Stage, Bengaluru',

    address: '689-670 2nd floor , 7th main, 7th Cross Rd, BTM Layout 2nd Stage, Bengaluru, Karnataka 560076',

    phone: '+91 8951028839',

    comfort: 'Premium',

    tagline: 'DAY 1 OR 1 DAY YOU DECIDE!',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Monalisa', role: 'Personal Trainer', image: IMAGES.BTM2.trainer1 },

      { name: 'Deekshith', role: 'Personal Trainer', image: IMAGES.BTM2.trainer2 },

      { name: 'Mohan Raj', role: 'Personal Trainer', image: IMAGES.BTM2.trainer3 },

      { name: 'Vikram', role: 'Fitness Manager', image: IMAGES.BTM2.trainer4 },

      { name: 'Nidhin', role: 'Personal Trainer', image: IMAGES.BTM2.trainer5 },

      { name: 'Deelip', role: 'Personal Trainer', image: IMAGES.BTM2.trainer6 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Viper Training', 'Kettlebell', 'Battle Rope'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,500' },

      { duration: '3 Months', price: '₹6,000' },

      { duration: '6 Months', price: '₹7,500' },

      { duration: '12 Months', price: '₹10,000' },

    ],

    gallery: [

      IMAGES.BTM2.img3,

      IMAGES.BTM2.img4,

      IMAGES.BTM2.img6,

      IMAGES.BTM2.img7,

      IMAGES.BTM2.img8,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.62!3d12.90!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU0JzAwLjAiTiA3N8KwMzcnMTIuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/CX43f4uxn71A13999',

  },

  'wilson-garden': {

    name: 'Game On Fitness - Wilson Garden',

    location: 'Wilson Garden, Bengaluru',

    address: 'No.376, 21, 6th Cross Rd, opp. to traffic police station, Vinayaka Nagar, NGO Colony, Wilson Garden, Bengaluru, Karnataka 560027',

    phone: '+91 9663995409',

    comfort: 'Normal',

    tagline: 'LET THE GAINS BEGIN!',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Puneeth', role: 'General Trainer', image: IMAGES.WilsonGarden.trainer1 },

      { name: 'Ajay', role: 'Personal Trainer', image: IMAGES.WilsonGarden.trainer2 },

      { name: 'Sanjay', role: 'Personal Trainer', image: IMAGES.WilsonGarden.trainer3 },

      { name: 'Bharath', role: 'Personal Trainer', image: IMAGES.WilsonGarden.trainer4 },

      { name: 'Ravi', role: 'Personal Trainer', image: IMAGES.WilsonGarden.trainer5 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength Training', 'Viper Training', 'Kettlebell', 'Battle Rope'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,000' },

      { duration: '3 Months', price: '₹6,000' },

      { duration: '6 Months', price: '₹7,500' },

      { duration: '12 Months', price: '₹9,000' },

    ],

    gallery: [

      IMAGES.WilsonGarden.bgImg,

      IMAGES.WilsonGarden.img1,

      IMAGES.WilsonGarden.img2,

      IMAGES.WilsonGarden.img3,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.58!3d12.95!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU3JzAwLjAiTiA3N8KwMzQnNDguMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/6yza43p2DJmX9stb7',

  },

  'vijayanagar': {

    name: 'Game On Fitness Premium Club - Vijayanagar',

    location: 'Vijayanagar, Bengaluru',

    address: '119, 1st Floor 6th Main, 8th Cross Rd, next to BGS Stadium, MC Layout, Vijayanagar, Bengaluru, Karnataka 560040',

    phone: '+91 9008589955',

    comfort: 'Premium',

    tagline: 'IT\'S NEVER TOO LATE AND YOU ARE NEVER TOO OLD TO BECOME BETTER!',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Trainer 1', role: 'Personal Trainer', image: IMAGES.Vijayanagar.trainer1 },

      { name: 'Trainer 2', role: 'General Trainer & Personal Trainer', image: IMAGES.Vijayanagar.trainer2 },

      { name: 'Trainer 3', role: 'Personal Trainer', image: IMAGES.Vijayanagar.trainer3 },

      { name: 'Trainer 4', role: 'Personal Trainer', image: IMAGES.Vijayanagar.trainer4 },

      { name: 'Trainer 5', role: 'Personal Trainer', image: IMAGES.Vijayanagar.trainer5 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Viper Training', 'Kettlebell', 'Battle Rope'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Group Classes', icon: Users },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,500' },

      { duration: '3 Months', price: '₹6,000' },

      { duration: '6 Months', price: '₹8,500' },

      { duration: '12 Months', price: '₹10,000' },

    ],

    gallery: [

      IMAGES.JPNagar.img3,

      IMAGES.JPNagar.img4,

      IMAGES.JPNagar.img5,

      IMAGES.JPNagar.img6,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.57!3d12.86!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDUxJzM2LjAiTiA3N8KwMzQnMTIuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/PHcJbpHfeF8nPHZAA?g_st=ac',

  },

  'akshayanagar': {

    name: 'Game On Fitness Luxury Club - Akshayanagar',

    location: 'Akshayanagar, Bengaluru',

    address: '2nd Floor, near, above Reliance Smart, Bhagyalakshmi Avenue, DLF Newtown, Akshayanagar, Bengaluru, Karnataka 560114',

    phone: '+91 8431198114',

    comfort: 'Luxury',

    tagline: 'EMPOWER YOURSELF TO MAKE THE CHANGE YOU NEED TO MAKE',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Akshay', role: 'Personal Trainer', image: IMAGES.Akshayanagar.trainer1 },

      { name: 'Ayush', role: 'Personal Trainer', image: IMAGES.Akshayanagar.trainer2 },

      { name: 'Nagendra', role: 'Personal Trainer', image: IMAGES.Akshayanagar.trainer3 },

      { name: 'Rahid', role: 'Fitness Manager', image: IMAGES.Akshayanagar.trainer4 },

      { name: 'Chandu', role: 'Personal Trainer', image: IMAGES.Akshayanagar.trainer5 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength Training', 'Viper Training', 'Kettlebell', 'Battle Rope'],

      },

      {

        category: 'Group Classes',

        items: ['Zumba', 'Pilates', 'Latin Bolly', 'HIIT', 'Dance Fit', 'Yoga', 'Power Yoga', 'Bolly-Beats', 'Tae Bo', 'Tabata', 'Bootcamp', 'CrossFit', 'Circuit Training', 'ABT', 'Dance Fitness'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

      { name: 'Transformation', icon: Activity },

      { name: 'GX Studio', icon: Users },

    ],

    pricing: [

      { duration: '1 Month', price: '₹4,000' },

      { duration: '3 Months', price: '₹7,000' },

      { duration: '6 Months', price: '₹8,000' },

      { duration: '12 Months', price: '₹11,000' },

    ],

    gallery: [

      IMAGES.Akshayanagar.img1,

      IMAGES.Akshayanagar.img11,

      IMAGES.Akshayanagar.img4,

      IMAGES.Akshayanagar.img8,

      IMAGES.Akshayanagar.img9,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.63!3d12.85!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDUxJzAwLjAiTiA3N8KwMzcnNDguMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/SfTTMEdjzdjsesRU9?g_st=ac',

  },

  'sarjapur-road': {

    name: 'Game On Fitness Premium Club - Sarjapur Road (Bellandur gate)',

    location: 'Sarjapur Road, Bengaluru',

    address: 'No 648 E 3rd floor, next to more mega store, Marathahalli - Sarjapur Main rd, gate, Bellandur, Bengaluru, Karnataka 560035',

    phone: '+91 8618086458',

    comfort: 'Premium',

    tagline: 'YOUR FITNESS JOURNEY STARTS HERE',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'Monika', role: 'Membership Coordinator', image: IMAGES.SarjapurRoad.trainer1 },

      { name: 'Shivam', role: 'Personal Trainer', image: IMAGES.SarjapurRoad.trainer2 },

      { name: 'Gowtham', role: 'General Trainer', image: IMAGES.SarjapurRoad.trainer3 },

      { name: 'Arun', role: 'Personal Trainer', image: IMAGES.SarjapurRoad.trainer4 },

      { name: 'Arun Kittu', role: 'Fitness Manager & Personal Trainer', image: IMAGES.SarjapurRoad.trainer5 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Kettlebell', 'Battle Rope'],

      },

      {

        category: 'Group Classes',

        items: ['Zumba', 'Yoga', 'Power Yoga', 'Bolly-Dance', 'Tae Bo', 'Tabata', 'Body Combat', 'CrossFit', 'Circuit Training', 'ABT', 'Dance Fitness'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

    ],

    pricing: [

      { duration: '1 Month', price: '₹3,500' },

      { duration: '3 Months', price: '₹7,000' },

      { duration: '6 Months', price: '₹8,500' },

      { duration: '12 Months', price: '₹10,500' },

    ],

    gallery: [

      IMAGES.SarjapurRoad.img1,

      IMAGES.SarjapurRoad.img4,

      IMAGES.SarjapurRoad.img5,

      IMAGES.SarjapurRoad.img7,

      IMAGES.SarjapurRoad.img8,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.66!3d12.90!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU0JzAwLjAiTiA3N8KwMzknMzYuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/aqFxt3q8RMwPYbmH7?g_st=ac',

  },

  'kasavanahalli': {

    name: 'Game On Fitness Luxury Club - Kasavanahalli',

    location: 'Kasavanahalli, Bengaluru',

    address: '3rd Floor, Hosa Rd, next to Vishal Mega Mart, Kasavanahalli, Bengaluru, Karnataka 560035',

    phone: '+91 7259348811',

    comfort: 'Luxury',

    tagline: 'YOUR FITNESS JOURNEY STARTS HERE',

    hours: [

      { day: 'Monday', time: '5:00 AM – 11:00 PM' },

      { day: 'Tuesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Wednesday', time: '5:00 AM – 11:00 PM' },

      { day: 'Thursday', time: '5:00 AM – 11:00 PM' },

      { day: 'Friday', time: '5:00 AM – 11:00 PM' },

      { day: 'Saturday', time: '5:00 AM – 11:00 PM' },

      { day: 'Sunday', time: '6:00 AM – 10:00 PM' },

    ],

    team: [

      { name: 'R Sunil', role: 'Personal Trainer', image: IMAGES.Kasavanahalli.trainer1 },

      { name: 'Vishal Manjunath', role: 'Personal Trainer', image: IMAGES.Kasavanahalli.trainer2 },

      { name: 'BS Chandra', role: 'Personal Trainer', image: IMAGES.Kasavanahalli.trainer3 },

      { name: 'Avinash', role: 'Personal Trainer', image: IMAGES.Kasavanahalli.trainer4 },

      { name: 'Samrat Singh', role: 'Personal Trainer', image: IMAGES.Kasavanahalli.trainer5 },

      { name: 'Girish', role: 'Personal Trainer', image: IMAGES.Kasavanahalli.trainer6 },

    ],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Kettlebell', 'Battle Rope'],

      },

      {

        category: 'Group Classes',

        items: ['Zumba', 'Yoga', 'Power Yoga', 'HIIT', 'Dance Fitness', 'Tabata', 'Circuit Training', 'ABT'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

      { name: 'Group Classes', icon: Users },

    ],

    pricing: [

      { duration: '1 Month', price: '₹4,000' },

      { duration: '3 Months', price: '₹8,500' },

      { duration: '6 Months', price: '₹11,000' },

      { duration: '12 Months', price: '₹16,000' },

    ],

    gallery: [

      IMAGES.Kasavanahalli.bgImg,

      IMAGES.Kasavanahalli.img1,

      IMAGES.Kasavanahalli.img2,

      IMAGES.Kasavanahalli.img3,

      IMAGES.Kasavanahalli.img4,

      IMAGES.Kasavanahalli.img5,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.67!3d12.90!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU0JzA1LjAiTiA3N8KwNDAnMjEuMCJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/V4mjLpWDW9zsA6FZ7?g_st=ac',

  },

  'bellandur': {

    name: 'Game On Fitness Luxury Club - Bellandur',

    location: 'Bellandur, Bengaluru',

    address: '2nd & 3rd Floor, 71/1, Opp. EcoWorld South Gate, Bhoganahalli, Bellandur, Bengaluru, Karnataka 560103',

    phone: '+91 96063 69911',

    comfort: 'Luxury',

    tagline: 'YOUR FITNESS JOURNEY STARTS HERE',

    hours: [

      { day: 'Monday', time: 'Open 24 Hours' },

      { day: 'Tuesday', time: 'Open 24 Hours' },

      { day: 'Wednesday', time: 'Open 24 Hours' },

      { day: 'Thursday', time: 'Open 24 Hours' },

      { day: 'Friday', time: 'Open 24 Hours' },

      { day: 'Saturday', time: 'Open 24 Hours' },

      { day: 'Sunday', time: 'Open 24 Hours' },

    ],

    team: [],

    programs: [

      {

        category: 'Fitness Gym',

        items: ['Weight Loss Program', 'Weight Gain Program', 'Body Toning', 'Cardio', 'Weight & Strength', 'Strength & Conditioning', 'Functional Training'],

      },

      {

        category: 'Group Classes',

        items: ['Dance Fit', 'CrossFit', 'Zumba', 'Yoga', 'HIIT', 'Kickboxing'],

      },

    ],

    facilities: [

      { name: 'Weight Training & Cardio', icon: Dumbbell },

      { name: 'BMI Report', icon: Activity },

      { name: 'Gym Orientation', icon: Compass },

      { name: 'Locker Facility', icon: Lock },

      { name: 'General Training', icon: Dumbbell },

      { name: 'Personal Training', icon: Users },

      { name: 'Changing Room & Rest Room', icon: ShowerHead },

      { name: 'Steam and Shower Facilities', icon: ThermometerSun },

      { name: 'Functional Training', icon: Activity },

      { name: 'Group Classes', icon: Users },

    ],

    pricing: [

      { duration: '12 Months', price: '₹18,999' },

    ],

    gallery: [

      IMAGES.Branches.bellandur,

    ],

    mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5!2d77.6832!3d12.9285!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU1JzQyLjYiTiA3N8KwNDAnNTkuNSJF!5e0!3m2!1sen!2sin!4v1234567890',

    mapsLink: 'https://maps.app.goo.gl/JEuiCtcGDHGfoe4U8',

  },

};

/** Short labels, localities and map coordinates used by cards, footer and metadata. */
export const branchMeta: Record<
  BranchSlug,
  { shortName: string; locality: string; lat: number; lng: number; cardImage: string }
> = {
  arekere: { shortName: 'Arekere', locality: 'Arekere', lat: 12.9077, lng: 77.6176, cardImage: IMAGES.Branches.arekere },
  'vijaya-bank-layout': { shortName: 'Vijaya Bank Layout', locality: 'Vijaya Bank Layout, Bannerghatta Road', lat: 12.9165, lng: 77.6101, cardImage: IMAGES.Branches.vijayaBankLayout },
  'btm-layout-1': { shortName: 'BTM 1st Stage', locality: 'BTM Layout 1st Stage', lat: 12.9135, lng: 77.6089, cardImage: IMAGES.Branches.btm1 },
  'btm-layout-2': { shortName: 'BTM 2nd Stage', locality: 'BTM Layout 2nd Stage', lat: 12.9142, lng: 77.6095, cardImage: IMAGES.Branches.btm2 },
  'wilson-garden': { shortName: 'Wilson Garden', locality: 'Wilson Garden', lat: 12.9519, lng: 77.5944, cardImage: IMAGES.Branches.wilsonGarden },
  vijayanagar: { shortName: 'Vijayanagar', locality: 'Vijayanagar (MC Layout)', lat: 12.9716, lng: 77.5375, cardImage: IMAGES.Branches.jpNagar },
  akshayanagar: { shortName: 'Akshayanagar', locality: 'Akshayanagar (DLF Newtown)', lat: 12.9077, lng: 77.6317, cardImage: IMAGES.Branches.akshayanagar },
  'sarjapur-road': { shortName: 'Sarjapur Road', locality: 'Sarjapur Road (Bellandur Gate)', lat: 12.9299, lng: 77.6838, cardImage: IMAGES.Branches.sarjapurRoad },
  kasavanahalli: { shortName: 'Kasavanahalli', locality: 'Kasavanahalli', lat: 12.9014, lng: 77.6725, cardImage: IMAGES.Branches.kasavanahalli },
  bellandur: { shortName: 'Bellandur', locality: 'Bellandur (Opp. EcoWorld South Gate)', lat: 12.9285, lng: 77.6832, cardImage: IMAGES.Branches.bellandur },
};

/** Branch slugs in display order. */
export const BRANCH_SLUGS: readonly BranchSlug[] = BRANCH_SLUG_LIST;

export const isBranchSlug = (slug: string | undefined): slug is BranchSlug =>
  !!slug && (BRANCH_SLUG_LIST as readonly string[]).includes(slug);

/** Public URL path of a branch page. */
export const branchPath = (slug: string) => `/gyms/${slug}`;

export const getBranch = (slug: string | undefined): BranchInfo | undefined =>
  isBranchSlug(slug) ? branchData[slug] : undefined;

/** Tier label as used across the site (the data calls the standard tier "Normal"). */
export const tierLabel = (branch: BranchInfo) =>
  branch.comfort === 'Normal' ? 'Standard' : branch.comfort;

/** Lowest and highest listed membership price for a branch, e.g. ['₹3,000', '₹9,500']. */
export function branchPriceRange(branch: BranchInfo): [string, string] | null {
  const prices = branch.pricing ?? [];
  if (!prices.length) return null;
  return [prices[0].price, prices[prices.length - 1].price];
}
