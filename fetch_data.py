"""Statcast data of one team (venezuela): the same as fetch_data_generic.py --country venezuela.

Usage: python fetch_data.py [--pitchers] [--year 2024]
"""
import sys

from fetch_data_generic import main

if __name__ == "__main__":
    sys.argv[1:1] = ["--country", "venezuela"]
    main()
