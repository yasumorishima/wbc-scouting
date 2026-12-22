"""Statcast data of one team (usa): the same as fetch_data_generic.py --country usa.

Usage: python fetch_data_usa.py [--pitchers] [--year 2024]
"""
import sys

from fetch_data_generic import main

if __name__ == "__main__":
    sys.argv[1:1] = ["--country", "usa"]
    main()
