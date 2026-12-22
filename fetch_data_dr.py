"""Statcast data of one team (dr): the same as fetch_data_generic.py --country dr.

Usage: python fetch_data_dr.py [--pitchers] [--year 2024]
"""
import sys

from fetch_data_generic import main

if __name__ == "__main__":
    sys.argv[1:1] = ["--country", "dr"]
    main()
